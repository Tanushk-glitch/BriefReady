import { createContext, useContext, useMemo, useState } from 'react'
import { useAuth, useUser } from '@clerk/clerk-react'

const AuthBridgeContext = createContext(null)

export function ClerkAuthBridge({ children }) {
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const { user } = useUser()

  const value = useMemo(
    () => ({
      clerkEnabled: true,
      isLoaded,
      isSignedIn,
      getToken,
      devUser: null,
      user: user
        ? {
            id: user.id,
            name: user.fullName || user.username || 'Workspace Member',
            email: user.primaryEmailAddress?.emailAddress || '',
            imageUrl: user.imageUrl,
          }
        : null,
      switchDevUser: null,
    }),
    [isLoaded, isSignedIn, getToken, user]
  )

  return <AuthBridgeContext.Provider value={value}>{children}</AuthBridgeContext.Provider>
}

const DEFAULT_DEV_USERS = [
  { id: 'dev_user_local', name: 'Alex Morgan (Lead)', email: 'alex@local.briefready.dev' },
  { id: 'dev_user_pm', name: 'Priya Nair (PM)', email: 'priya@local.briefready.dev' },
]

export function DevAuthBridge({ children }) {
  const [activeId, setActiveId] = useState(
    () => localStorage.getItem('br_dev_user_id') || DEFAULT_DEV_USERS[0].id
  )

  const activeUser =
    DEFAULT_DEV_USERS.find((u) => u.id === activeId) || DEFAULT_DEV_USERS[0]

  const value = useMemo(
    () => ({
      clerkEnabled: false,
      isLoaded: true,
      isSignedIn: true,
      getToken: null,
      devUser: activeUser,
      user: activeUser,
      devUsers: DEFAULT_DEV_USERS,
      switchDevUser: (id) => {
        localStorage.setItem('br_dev_user_id', id)
        setActiveId(id)
      },
    }),
    [activeUser]
  )

  return <AuthBridgeContext.Provider value={value}>{children}</AuthBridgeContext.Provider>
}

export function useAuthBridge() {
  const ctx = useContext(AuthBridgeContext)
  if (!ctx) {
    throw new Error('useAuthBridge must be used inside an auth bridge provider')
  }
  return ctx
}
