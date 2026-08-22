import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db, ensureFirebaseSession, isFirebaseConfigured } from './firebase'
import { appSettings } from './firebaseConfig'

const businessId = appSettings.businessId

async function requireFirebase() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add your Firebase web app values in src/services/firebaseConfig.js.')
  }
  await ensureFirebaseSession()
}

function getFirestoreErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Firestore permission denied. Enable Anonymous Auth and publish firestore.rules in Firebase Console > Firestore Database > Rules.'
  }

  return error instanceof Error ? error.message : 'Unable to read Firestore data.'
}

function throwFriendlyFirestoreError(error) {
  throw new Error(getFirestoreErrorMessage(error))
}

function subscribeToCollection(collectionName, callback, fallback = [], onError = () => {}) {
  if (!isFirebaseConfigured || !db) {
    callback(fallback)
    return () => {}
  }

  const collectionRef = collection(db, collectionName)
  const itemsQuery = query(
    collectionRef,
    where('businessId', '==', businessId),
  )

  return onSnapshot(
    itemsQuery,
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .sort((a, b) => {
          const aDate = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0
          const bDate = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0
          return bDate - aDate
        })
      callback(items)
    },
    (error) => onError(getFirestoreErrorMessage(error)),
  )
}

export function subscribeCustomers(callback, onError) {
  return subscribeToCollection('customers', callback, [], onError)
}

export function subscribeMessages(callback, onError) {
  return subscribeToCollection('messages', callback, [], onError)
}

export function subscribeTemplates(callback, onError = () => {}) {
  if (!isFirebaseConfigured || !db) {
    callback([])
    return () => {}
  }

  const templatesQuery = query(
    collection(db, 'templates'),
    where('businessId', '==', businessId),
    where('active', '==', true),
  )

  return onSnapshot(
    templatesQuery,
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
      callback(items)
    },
    (error) => onError(getFirestoreErrorMessage(error)),
  )
}

export async function createCustomer(customer) {
  await requireFirebase()

  try {
    const docRef = await addDoc(collection(db, 'customers'), {
      businessId,
      name: customer.name,
      phone: customer.phone,
      gender: customer.gender || '',
      city: customer.city,
      age: customer.age ? Number(customer.age) : null,
      address: customer.address || '',
      purchaseDate: customer.purchaseDate,
      totalMessages: 0,
      lastMessageStatus: 'Not Sent',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    return { id: docRef.id, ...customer, totalMessages: 0, lastMessageStatus: 'Not Sent' }
  } catch (error) {
    throwFriendlyFirestoreError(error)
  }
}

export async function createMessageLog({ customer, message, templateId, status = 'Opened WhatsApp' }) {
  await requireFirebase()

  try {
    const messageRef = await addDoc(collection(db, 'messages'), {
      businessId,
      customerId: customer.id,
      customerName: customer.name,
      phone: customer.phone,
      templateId: templateId || null,
      message,
      status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    await updateDoc(doc(db, 'customers', customer.id), {
      totalMessages: increment(1),
      lastMessageStatus: status,
      updatedAt: serverTimestamp(),
    })

    return {
      id: messageRef.id,
      customerId: customer.id,
      customerName: customer.name,
      phone: customer.phone,
      templateId,
      message,
      status,
    }
  } catch (error) {
    throwFriendlyFirestoreError(error)
  }
}

export async function createTemplate(template) {
  await requireFirebase()

  try {
    const docRef = await addDoc(collection(db, 'templates'), {
      businessId,
      name: template.name,
      content: template.content,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    return { id: docRef.id, ...template, active: true }
  } catch (error) {
    throwFriendlyFirestoreError(error)
  }
}

export async function updateCustomer(customerId, customer) {
  await requireFirebase()

  await updateDoc(doc(db, 'customers', customerId), {
    name: customer.name,
    phone: customer.phone,
    gender: customer.gender || '',
    city: customer.city,
    age: customer.age ? Number(customer.age) : null,
    address: customer.address || '',
    purchaseDate: customer.purchaseDate,
    updatedAt: serverTimestamp(),
  })

  return { id: customerId, ...customer }
}

export async function deleteCustomer(customerId) {
  await requireFirebase()
  await deleteDoc(doc(db, 'customers', customerId))
}

export async function deleteCustomers(customerIds) {
  await requireFirebase()

  for (let index = 0; index < customerIds.length; index += 450) {
    const batch = writeBatch(db)
    customerIds.slice(index, index + 450).forEach((customerId) => {
      batch.delete(doc(db, 'customers', customerId))
    })
    await batch.commit()
  }
}
