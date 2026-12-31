import React, { useCallback, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { InternalClerkProvider } from '@clerk/react/internal'
import App from './App.jsx'
import { ClerkAuthBridge, DevAuthBridge } from './hooks/useAuthContext.jsx'
import './index.css'

// Exact runtime versions matching installed @clerk/react@6.22.4 / @clerk/shared@4.55.0
const CLERK_JS_VERSION = '6.50.6'
const CLERK_UI_VERSION = '1.48.0'

const CLERK_CDN_SOURCES = [
  {
    name: 'jsdelivr',
    jsUrl: `https://cdn.jsdelivr.net/npm/@clerk/clerk-js@${CLERK_JS_VERSION}/dist/clerk.browser.js`,
    uiUrl: `https://cdn.jsdelivr.net/npm/@clerk/ui@${CLERK_UI_VERSION}/dist/ui.browser.js`,
  },
  {
    name: 'unpkg',
    jsUrl: `https://unpkg.com/@clerk/clerk-js@${CLERK_JS_VERSION}/dist/clerk.browser.js`,
    uiUrl: `https://unpkg.com/@clerk/ui@${CLERK_UI_VERSION}/dist/ui.browser.js`,
  },
]

const CLERK_DARK_APPEARANCE = {
  variables: {
    colorPrimary: '#F15A3A',
    colorBackground: '#1A0C12',
    colorText: '#FFE2D2',
    colorTextSecondary: 'rgba(255, 226, 210, 0.72)',
    colorInputBackground: 'rgba(255, 226, 210, 0.06)',
    colorInputText: '#FFE2D2',
    borderRadius: '0.85rem',
  },
  elements: {
    card: 'bg-[#1A0C12]/70 border border-[#FFE2D2]/15 shadow-none backdrop-blur-2xl',
    headerTitle: 'text-[#FFE2D2]',
    headerSubtitle: 'text-[#FFE2D2]/70',
    socialButtonsBlockButton:
      'border border-[#FFE2D2]/15 bg-[#FFE2D2]/[0.06] text-[#FFE2D2] hover:bg-[#FFE2D2]/[0.12]',
    formFieldInput:
      'border-[#FFE2D2]/15 bg-[#FFE2D2]/[0.06] text-[#FFE2D2] focus:border-[#F15A3A]',
    formButtonPrimary: 'bg-[#F15A3A] hover:bg-[#FF7052] text-[#FFFFFF]',
    footerActionLink: 'text-[#FF9B77] hover:text-[#FFE2D2]',
  },
}

function normalizeEnvValue(raw) {
  let value = String(raw || '').trim()
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim()
  }
  return value
}

function decodeBase64Flexible(input) {
  // Handle URL-safe base64 characters and missing "=" padding (Clerk strips padding).
  let b64 = input.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')
  const mod = b64.length % 4
  if (mod === 1) {
    throw new Error('Invalid base64 length')
  }
  if (mod > 0) {
    b64 += '='.repeat(4 - mod)
  }
  return atob(b64)
}

function validatePublishableKey(raw) {
  const key = normalizeEnvValue(raw)
  if (!key) {
    return { valid: false, key: '', prefix: null, reason: 'missing', hostValid: false }
  }

  const prefixMatch = key.match(/^(pk_(?:test|live)_)/)
  if (!prefixMatch) {
    return {
      valid: false,
      key: '',
      prefix: 'other',
      reason: 'expected pk_test_ or pk_live_ prefix',
      hostValid: false,
    }
  }

  const prefix = prefixMatch[1]
  const encoded = key.slice(prefix.length)
  if (!encoded) {
    return {
      valid: false,
      key: '',
      prefix,
      reason: 'missing encoded domain payload',
      hostValid: false,
    }
  }

  let decoded
  try {
    decoded = decodeBase64Flexible(encoded)
  } catch {
    return {
      valid: false,
      key: '',
      prefix,
      reason: 'base64 decode failed',
      hostValid: false,
    }
  }

  // Strip optional trailing "$" used by Clerk publishable keys
  const host = decoded.trim().replace(/\$$/, '')
  const hostValid = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(host)

  if (!hostValid) {
    return {
      valid: false,
      key: '',
      prefix,
      reason: 'decoded frontend API host check failed',
      hostValid: false,
    }
  }

  return { valid: true, key, prefix, reason: 'ok', hostValid: true }
}

class ClerkErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unable to initialize authentication service.',
    }
  }

  componentDidCatch(error) {
    console.warn(
      '[BriefReady] Clerk initialization error boundary caught:',
      error?.code || error?.message
    )
    if (this.props.onError) {
      this.props.onError(error)
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

const keyCheck = validatePublishableKey(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY)

if (!keyCheck.valid && keyCheck.reason !== 'missing') {
  console.warn(
    `[BriefReady] VITE_CLERK_PUBLISHABLE_KEY is present (prefix=${keyCheck.prefix}, hostValid=${keyCheck.hostValid}) but failed validation: ${keyCheck.reason}.`
  )
} else if (import.meta.env.DEV && !keyCheck.valid) {
  console.info('[BriefReady] VITE_CLERK_PUBLISHABLE_KEY is not set; using local dev workspace mode.')
}

function Root() {
  const [cdnIndex, setCdnIndex] = useState(0)
  const [clerkFatal, setClerkFatal] = useState(false)

  const handleTryNextCdn = useCallback(() => {
    setCdnIndex((prev) => {
      if (prev + 1 < CLERK_CDN_SOURCES.length) {
        return prev + 1
      }
      return 0
    })
  }, [])

  const handleBoundaryError = useCallback(() => {
    setCdnIndex((prev) => {
      if (prev + 1 < CLERK_CDN_SOURCES.length) {
        return prev + 1
      }
      setClerkFatal(true)
      return prev
    })
  }, [])

  if (!keyCheck.valid) {
    const initError =
      keyCheck.reason === 'missing'
        ? null
        : `Sign-in configuration issue: VITE_CLERK_PUBLISHABLE_KEY is present but invalid (${keyCheck.reason}). You can still explore via Try Demo.`
    return (
      <DevAuthBridge clerkInitError={initError}>
        <App />
      </DevAuthBridge>
    )
  }

  if (clerkFatal) {
    return (
      <DevAuthBridge clerkInitError="Sign-in service could not be initialized from the configured CDN. Please refresh to retry or explore via Try Demo.">
        <App />
      </DevAuthBridge>
    )
  }

  const activeCdn = CLERK_CDN_SOURCES[cdnIndex]

  return (
    <ClerkErrorBoundary
      key={activeCdn.name}
      onError={handleBoundaryError}
      fallback={
        <DevAuthBridge clerkInitError="Sign-in service encountered a loading error. Please refresh or explore via Try Demo.">
          <App />
        </DevAuthBridge>
      }
    >
      {/* Core 3 (@clerk/react v6) reads __internal_clerkJSUrl / __internal_clerkUIUrl
          instead of the deprecated Core 2 clerkJSUrl prop. */}
      <InternalClerkProvider
        publishableKey={keyCheck.key}
        appearance={CLERK_DARK_APPEARANCE}
        __internal_clerkJSUrl={activeCdn.jsUrl}
        __internal_clerkUIUrl={activeCdn.uiUrl}
        scriptLoadTimeout={8000}
      >
        <ClerkAuthBridge onRetryCdn={handleTryNextCdn} activeCdnName={activeCdn.name}>
          <App />
        </ClerkAuthBridge>
      </InternalClerkProvider>
    </ClerkErrorBoundary>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
)
