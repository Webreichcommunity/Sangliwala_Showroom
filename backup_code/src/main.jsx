import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const cacheCleanupVersion = 'auth-email-login-v2'

async function clearOldAppShell() {
  if (!('localStorage' in window)) return
  if (localStorage.getItem('sangliwalaCacheCleanup') === cacheCleanupVersion) return

  if ('serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map((registration) => registration.unregister()))
  }

  if ('caches' in window) {
    const cacheNames = await caches.keys()
    await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)))
  }

  localStorage.setItem('sangliwalaCacheCleanup', cacheCleanupVersion)
}

clearOldAppShell().catch(() => {})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
