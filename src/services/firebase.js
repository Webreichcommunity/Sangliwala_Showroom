import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { enableIndexedDbPersistence, getFirestore } from 'firebase/firestore'
import { firebaseConfig } from './firebaseConfig'

export const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean)

const firebaseAppName = `sangliwala-showroom-${firebaseConfig.projectId || 'default'}`

export const firebaseApp = isFirebaseConfigured
  ? getApps().some((app) => app.name === firebaseAppName)
    ? getApp(firebaseAppName)
    : initializeApp(firebaseConfig, firebaseAppName)
  : null
export const auth = firebaseApp ? getAuth(firebaseApp) : null
export const db = firebaseApp ? getFirestore(firebaseApp) : null

if (db && typeof window !== 'undefined') {
  enableIndexedDbPersistence(db).catch(() => {})
}

export const firebaseConfigStatus = {
  missingKeys: Object.entries(firebaseConfig)
    .filter(([, value]) => !value)
    .map(([key]) => key),
}

export function ensureFirebaseSession() {
  if (!isFirebaseConfigured || !auth) {
    return Promise.reject(new Error('Live sync is not configured yet.'))
  }

  if (!auth.currentUser) {
    return Promise.reject(new Error('Please login again to continue.'))
  }

  return Promise.resolve(auth.currentUser)
}
