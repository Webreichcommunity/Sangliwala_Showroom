import { initializeApp } from 'firebase/app'
import { getAuth, signInAnonymously } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { firebaseConfig } from './firebaseConfig'

export const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean)

export const firebaseApp = isFirebaseConfigured ? initializeApp(firebaseConfig) : null
export const auth = firebaseApp ? getAuth(firebaseApp) : null
export const db = firebaseApp ? getFirestore(firebaseApp) : null

export const firebaseConfigStatus = {
  missingKeys: Object.entries(firebaseConfig)
    .filter(([, value]) => !value)
    .map(([key]) => key),
}

let authPromise = null

function getFriendlyAuthError(error) {
  const code = error?.code || ''

  if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') {
    return new Error(
      'Firebase Anonymous Auth is not enabled. Open Firebase Console > Authentication > Sign-in method, enable Anonymous, then refresh this app.',
    )
  }

  return error instanceof Error ? error : new Error('Unable to connect to Firebase Authentication.')
}

export function ensureFirebaseSession() {
  if (!isFirebaseConfigured || !auth) {
    return Promise.reject(new Error('Firebase is not configured. Add your Firebase web app values in src/services/firebaseConfig.js.'))
  }

  if (!authPromise) {
    authPromise = signInAnonymously(auth).catch((error) => {
      authPromise = null
      throw getFriendlyAuthError(error)
    })
  }

  return authPromise
}
