import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { pageAccessOptions, superAdminPageAccess } from '../data/appConfig'
import { mirrorLocalData, readLocalUsers } from '../utils/localDataStore'
import { auth, db, isFirebaseConfigured } from './firebase'
import { appSettings, firebaseConfig } from './firebaseConfig'

export const SUPERADMIN_EMAIL = 'sangliwala@gmail.com'
export const SUPERADMIN_PASSWORD = 'admin123'
export const STAFF_USER_LIMIT = 4

const businessId = appSettings.businessId
const provisioningAppName = 'sangliwala-user-provisioning'

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

export function isSuperAdminEmail(email) {
  return normalizeEmail(email) === SUPERADMIN_EMAIL
}

function requireAuthSetup() {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error('Firebase is not configured yet.')
  }
}

function getSecondaryAuth() {
  const app = getApps().some((item) => item.name === provisioningAppName)
    ? getApp(provisioningAppName)
    : initializeApp(firebaseConfig, provisioningAppName)

  return getAuth(app)
}

function withRequiredPermissions(permissions = []) {
  return Array.from(new Set([...permissions, 'about']))
}

export function getFriendlyAuthError(error) {
  const code = error?.code || ''

  if (code === 'auth/operation-not-allowed') {
    return 'Enable Email/Password sign-in in Firebase Authentication, then try again.'
  }

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return 'Email or password is incorrect.'
  }

  if (code === 'auth/user-disabled') {
    return 'This Firebase user is disabled. Enable the user in Firebase Authentication.'
  }

  if (code === 'auth/too-many-requests') {
    return 'Too many login attempts. Please wait a few minutes and try again.'
  }

  if (code === 'auth/email-already-in-use') {
    return 'This email is already registered in Firebase Authentication.'
  }

  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.'
  }

  if (code === 'auth/invalid-email') {
    return 'Enter a valid email address.'
  }

  if (code === 'permission-denied') {
    return 'You do not have permission for this action.'
  }

  return error instanceof Error ? error.message : 'Authentication failed.'
}

export function watchAuthState(callback) {
  requireAuthSetup()
  return onAuthStateChanged(auth, callback)
}

export async function ensureUserProfile(user) {
  requireAuthSetup()
  const email = normalizeEmail(user.email)
  const userRef = doc(db, 'users', user.uid)

  if (isSuperAdminEmail(email)) {
    const profile = {
      uid: user.uid,
      businessId,
      name: user.displayName || 'Sangliwala Super Admin',
      email,
      role: 'superadmin',
      active: true,
      permissions: superAdminPageAccess,
      isOnline: true,
      lastLoginAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }

    try {
      await setDoc(userRef, { ...profile, createdAt: serverTimestamp() }, { merge: true })
      return { ...profile, createdAt: new Date(), lastLoginAt: new Date(), lastActiveAt: new Date() }
    } catch (error) {
      return {
        ...profile,
        createdAt: new Date(),
        lastLoginAt: new Date(),
        lastActiveAt: new Date(),
        profileSyncError: getFriendlyAuthError(error),
      }
    }
  }

  const snapshot = await getDoc(userRef)
  if (!snapshot.exists()) {
    throw new Error('This account has not been approved by the superadmin.')
  }

  const profile = { uid: user.uid, ...snapshot.data() }
  if (!profile.active || profile.deletedAt) {
    throw new Error('This user is not active. Contact the superadmin.')
  }

  await updateDoc(userRef, {
    isOnline: true,
    lastLoginAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return { ...profile, email }
}

export async function signInUser(email, password) {
  requireAuthSetup()
  const cleanEmail = normalizeEmail(email)

  try {
    const credential = await signInWithEmailAndPassword(auth, cleanEmail, password)
    return await ensureUserProfile(credential.user)
  } catch (error) {
    if (
      isSuperAdminEmail(cleanEmail)
      && password === SUPERADMIN_PASSWORD
      && (error?.code === 'auth/invalid-credential' || error?.code === 'auth/user-not-found')
    ) {
      throw new Error('Admin account is not ready in Firebase Authentication. Create or update sangliwala@gmail.com with password admin123, then login again.')
    }

    throw new Error(getFriendlyAuthError(error))
  }
}

export async function createFirstAdminAccount({ name, email, password }) {
  requireAuthSetup()
  const cleanEmail = normalizeEmail(email)

  if (!isSuperAdminEmail(cleanEmail)) {
    throw new Error(`First admin email must be ${SUPERADMIN_EMAIL}.`)
  }

  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.')
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password)
    await updateProfile(credential.user, { displayName: name?.trim() || 'Sangliwala Super Admin' })
    return await ensureUserProfile(credential.user)
  } catch (error) {
    if (error?.code === 'auth/email-already-in-use') {
      throw new Error('First admin already exists. Use the Login tab with this email and password.')
    }

    throw new Error(getFriendlyAuthError(error))
  }
}

export async function signOutUser() {
  if (auth?.currentUser && db) {
    await markUserOffline(auth.currentUser.uid).catch(() => {})
  }
  if (auth) await firebaseSignOut(auth)
}

export function subscribeUsers(callback, onError = () => {}) {
  if (!isFirebaseConfigured || !db) {
    callback(readLocalUsers())
    return () => {}
  }

  const usersQuery = query(collection(db, 'users'), where('businessId', '==', businessId))
  return onSnapshot(
    usersQuery,
    (snapshot) => {
      const items = snapshot.docs
          .map((item) => ({ uid: item.id, ...item.data() }))
          .filter((item) => !item.deletedAt)
          .sort((a, b) => {
            if (a.role === 'superadmin') return -1
            if (b.role === 'superadmin') return 1
            return String(a.name || '').localeCompare(String(b.name || ''))
          })
      mirrorLocalData('users', items)
      callback(items)
    },
    (error) => onError(getFriendlyAuthError(error)),
  )
}

export async function createManagedUser({ name, email, password, permissions }) {
  requireAuthSetup()
  const cleanEmail = normalizeEmail(email)

  if (!name.trim() || !cleanEmail || !password) {
    throw new Error('Name, email, and password are required.')
  }

  if (isSuperAdminEmail(cleanEmail)) {
    throw new Error('This email is reserved for the superadmin.')
  }

  const allowedPermissions = pageAccessOptions
    .map((page) => page.id)
    .filter((pageId) => withRequiredPermissions(permissions).includes(pageId))

  if (!allowedPermissions.length) {
    throw new Error('Select at least one page access for this user.')
  }

  const secondaryAuth = getSecondaryAuth()
  try {
    const credential = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, password)
    await updateProfile(credential.user, { displayName: name.trim() })

    await setDoc(doc(db, 'users', credential.user.uid), {
      uid: credential.user.uid,
      businessId,
      name: name.trim(),
      email: cleanEmail,
      role: 'staff',
      active: true,
      permissions: allowedPermissions,
      isOnline: false,
      totalSeconds: 0,
      totalCustomers: 0,
      totalMessages: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    throw new Error(getFriendlyAuthError(error))
  } finally {
    await firebaseSignOut(secondaryAuth).catch(() => {})
  }
}

export async function updateManagedUser(uid, updates) {
  requireAuthSetup()
  const allowedPermissions = pageAccessOptions
    .map((page) => page.id)
    .filter((pageId) => withRequiredPermissions(updates.permissions).includes(pageId))

  if (!allowedPermissions.length) {
    throw new Error('Select at least one page access for this user.')
  }

  await updateDoc(doc(db, 'users', uid), {
    name: String(updates.name || '').trim(),
    active: Boolean(updates.active),
    permissions: allowedPermissions,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteManagedUser(uid) {
  requireAuthSetup()
  await updateDoc(doc(db, 'users', uid), {
    active: false,
    permissions: [],
    deletedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function sendManagedUserPasswordReset(email) {
  requireAuthSetup()
  try {
    await sendPasswordResetEmail(auth, normalizeEmail(email))
  } catch (error) {
    throw new Error(getFriendlyAuthError(error))
  }
}

export async function markUserOnline(uid) {
  if (!isFirebaseConfigured || !db || !uid) return
  await updateDoc(doc(db, 'users', uid), {
    isOnline: true,
    lastActiveAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function markUserOffline(uid) {
  if (!isFirebaseConfigured || !db || !uid) return
  await updateDoc(doc(db, 'users', uid), {
    isOnline: false,
    lastActiveAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function addActiveSeconds(uid, seconds) {
  if (!isFirebaseConfigured || !db || !uid || seconds <= 0) return
  await updateDoc(doc(db, 'users', uid), {
    isOnline: true,
    lastActiveAt: serverTimestamp(),
    totalSeconds: increment(seconds),
    updatedAt: serverTimestamp(),
  })
}
