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

function isValidPublishableKey(key) {
  if (!key || !/^pk_(test|live)_/.test(key)) return false
  const encoded = key.replace(/^pk_(test|live)_/, '')
  try {
    const decoded = atob(encoded)
    return /^[a-z0-9.-]+\.[a-z]{2,}\$$/i.test(decoded)
  } catch {
    return false
  }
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
    console.warn('[BriefReady] Clerk initialization error boundary caught:', error?.code || error?.message)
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

const rawPublishableKey = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim()
const hasValidKey = isValidPublishableKey(rawPublishableKey)

if (rawPublishableKey && !hasValidKey) {
  console.warn(
    '[BriefReady] VITE_CLERK_PUBLISHABLE_KEY appears invalid or malformed; falling back to demo/local mode instead of loading Clerk from an invalid host.'
  )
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

  if (!hasValidKey || clerkFatal) {
    return (
      <DevAuthBridge>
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
        <DevAuthBridge>
          <App />
        </DevAuthBridge>
      }
    >
      {/* Core 3 (@clerk/react v6) reads __internal_clerkJSUrl / __internal_clerkUIUrl
          instead of the deprecated Core 2 clerkJSUrl prop. */}
      <InternalClerkProvider
        publishableKey={rawPublishableKey}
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
