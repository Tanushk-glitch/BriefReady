import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth, useClerk, useUser } from '@clerk/react'
import { startDemoSessionRequest } from '../lib/api'

const CLERK_LOAD_TIMEOUT_MS = 9000

const AuthBridgeContext = createContext(null)

const DEMO_TOKEN_KEY = 'br_demo_session_token'
const DEMO_USER_KEY = 'br_demo_session_user'
const DEV_SESSION_KEY = 'br_local_dev_signed_in'
const DEV_USER_ID_KEY = 'br_dev_user_id'

function loadStoredDemo() {
  try {
    const token = sessionStorage.getItem(DEMO_TOKEN_KEY)
    const userJson = sessionStorage.getItem(DEMO_USER_KEY)
    if (!token || !userJson) return null
    return { token, user: JSON.parse(userJson) }
  } catch {
    return null
  }
}

function saveStoredDemo(token, user) {
  try {
    sessionStorage.setItem(DEMO_TOKEN_KEY, token)
    sessionStorage.setItem(DEMO_USER_KEY, JSON.stringify(user))
  } catch {
    // ignore storage quota errors
  }
}

function clearStoredDemo() {
  try {
    sessionStorage.removeItem(DEMO_TOKEN_KEY)
    sessionStorage.removeItem(DEMO_USER_KEY)
  } catch {
    // ignore
  }
}

export function ClerkAuthBridge({ children, onRetryCdn, activeCdnName }) {
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const { user } = useUser()
  const clerk = useClerk()
  const { signOut: clerkSignOut } = clerk
  const [demoState, setDemoState] = useState(() => loadStoredDemo())
  const [demoLoading, setDemoLoading] = useState(false)
  const [clerkLoadError, setClerkLoadError] = useState(null)

  useEffect(() => {
    if (isLoaded && clerk?.status !== 'error') {
      setClerkLoadError(null)
      return undefined
    }

    if (clerk?.status === 'error') {
      setClerkLoadError(
        `Sign-in service failed to load via ${activeCdnName || 'CDN'}. You can retry or continue with Try Demo.`
      )
      return undefined
    }

    const statusPoll = setInterval(() => {
      if (clerk?.status === 'error') {
        setClerkLoadError(
          `Sign-in service failed to load via ${activeCdnName || 'CDN'}. You can retry or continue with Try Demo.`
        )
        clearInterval(statusPoll)
      }
    }, 500)

    const timeoutId = setTimeout(() => {
      if (!isLoaded) {
        setClerkLoadError(
          'Sign-in took too long to load (possible DNS/CDN issue). You can retry or continue with Try Demo.'
        )
      }
    }, CLERK_LOAD_TIMEOUT_MS)

    return () => {
      clearInterval(statusPoll)
      clearTimeout(timeoutId)
    }
  }, [isLoaded, clerk, activeCdnName])

  const retryClerkLoad = useCallback(() => {
    setClerkLoadError(null)
    if (onRetryCdn) {
      onRetryCdn()
    }
  }, [onRetryCdn])

  const startDemoSession = useCallback(async () => {
    setDemoLoading(true)
    try {
      const data = await startDemoSessionRequest()
      const demoUser = {
        id: data.user.user_id,
        name: data.user.name || 'Judge Demo Workspace',
        email: data.user.email || 'demo@briefready.app',
        isDemo: true,
      }
      saveStoredDemo(data.token, demoUser)
      setDemoState({ token: data.token, user: demoUser })
      return true
    } finally {
      setDemoLoading(false)
    }
  }, [])

  const exitDemoSession = useCallback(() => {
    clearStoredDemo()
    setDemoState(null)
  }, [])

  const signOutAll = useCallback(async () => {
    clearStoredDemo()
    setDemoState(null)
    if (isSignedIn) {
      await clerkSignOut()
    }
  }, [isSignedIn, clerkSignOut])

  const value = useMemo(() => {
    const isDemo = Boolean(demoState?.token)
    const effectiveLoaded = isLoaded || Boolean(clerkLoadError)
    return {
      clerkEnabled: true,
      isLoaded: effectiveLoaded,
      isSignedIn: isSignedIn || isDemo,
      isDemo,
      demoToken: demoState?.token || null,
      demoLoading,
      clerkLoadError,
      retryClerkLoad,
      getToken: isDemo ? null : getToken,
      devUser: null,
      user: isDemo
        ? demoState.user
        : user
          ? {
              id: user.id,
              name: user.fullName || user.username || 'Workspace Member',
              email: user.primaryEmailAddress?.emailAddress || '',
              imageUrl: user.imageUrl,
              isDemo: false,
            }
          : null,
      startDemoSession,
      exitDemoSession,
      signOut: signOutAll,
      switchDevUser: null,
    }
  }, [isLoaded, clerkLoadError, retryClerkLoad, isSignedIn, getToken, user, demoState, demoLoading, startDemoSession, exitDemoSession, signOutAll])

  return <AuthBridgeContext.Provider value={value}>{children}</AuthBridgeContext.Provider>
}

const DEFAULT_DEV_USERS = [
  { id: 'dev_user_local', name: 'Alex Morgan', email: 'alex@local.briefready.dev' },
  { id: 'dev_user_pm', name: 'Priya Nair', email: 'priya@local.briefready.dev' },
]

export function DevAuthBridge({ children, clerkInitError = null }) {
  const [devSignedIn, setDevSignedIn] = useState(
    () => sessionStorage.getItem(DEV_SESSION_KEY) === '1'
  )
  const [activeId, setActiveId] = useState(
    () => localStorage.getItem(DEV_USER_ID_KEY) || DEFAULT_DEV_USERS[0].id
  )
  const [demoState, setDemoState] = useState(() => loadStoredDemo())
  const [demoLoading, setDemoLoading] = useState(false)

  const activeDevUser =
    DEFAULT_DEV_USERS.find((u) => u.id === activeId) || DEFAULT_DEV_USERS[0]

  const startDemoSession = useCallback(async () => {
    setDemoLoading(true)
    try {
      const data = await startDemoSessionRequest()
      const demoUser = {
        id: data.user.user_id,
        name: data.user.name || 'Judge Demo Workspace',
        email: data.user.email || 'demo@briefready.app',
        isDemo: true,
      }
      saveStoredDemo(data.token, demoUser)
      setDemoState({ token: data.token, user: demoUser })
      return true
    } finally {
      setDemoLoading(false)
    }
  }, [])

  const exitDemoSession = useCallback(() => {
    clearStoredDemo()
    setDemoState(null)
  }, [])

  const signInDevLocal = useCallback((userId) => {
    clearStoredDemo()
    setDemoState(null)
    if (userId) {
      localStorage.setItem(DEV_USER_ID_KEY, userId)
      setActiveId(userId)
    }
    sessionStorage.setItem(DEV_SESSION_KEY, '1')
    setDevSignedIn(true)
  }, [])

  const signOutDev = useCallback(() => {
    clearStoredDemo()
    setDemoState(null)
    sessionStorage.removeItem(DEV_SESSION_KEY)
    setDevSignedIn(false)
  }, [])

  const value = useMemo(() => {
    const isDemo = Boolean(demoState?.token)
    return {
      clerkEnabled: false,
      isLoaded: true,
      isSignedIn: isDemo || devSignedIn,
      isDemo,
      demoToken: demoState?.token || null,
      demoLoading,
      clerkLoadError: clerkInitError,
      retryClerkLoad: null,
      getToken: null,
      devUser: isDemo ? null : activeDevUser,
      user: isDemo ? demoState.user : devSignedIn ? { ...activeDevUser, isDemo: false } : null,
      devUsers: DEFAULT_DEV_USERS,
      startDemoSession,
      exitDemoSession,
      signInDevLocal,
      signOut: signOutDev,
      switchDevUser: (id) => {
        clearStoredDemo()
        setDemoState(null)
        localStorage.setItem(DEV_USER_ID_KEY, id)
        setActiveId(id)
        sessionStorage.setItem(DEV_SESSION_KEY, '1')
        setDevSignedIn(true)
      },
    }
  }, [activeDevUser, devSignedIn, demoState, demoLoading, clerkInitError, startDemoSession, exitDemoSession, signInDevLocal, signOutDev])

  return <AuthBridgeContext.Provider value={value}>{children}</AuthBridgeContext.Provider>
}

export function useAuthBridge() {
  const ctx = useContext(AuthBridgeContext)
  if (!ctx) {
    throw new Error('useAuthBridge must be used within ClerkAuthBridge or DevAuthBridge')
  }
  return ctx
}
