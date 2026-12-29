import React from 'react'
import ReactDOM from 'react-dom/client'
import { ClerkProvider } from '@clerk/clerk-react'
import App from './App.jsx'
import { ClerkAuthBridge, DevAuthBridge } from './hooks/useAuthContext.jsx'
import './index.css'

const publishableKey = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim()

function Root() {
  if (publishableKey) {
    return (
      <ClerkProvider publishableKey={publishableKey}>
        <ClerkAuthBridge>
          <App />
        </ClerkAuthBridge>
      </ClerkProvider>
    )
  }

  return (
    <DevAuthBridge>
      <App />
    </DevAuthBridge>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
)
