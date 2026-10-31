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
import { auth, db, ensureFirebaseSession, isFirebaseConfigured } from './firebase'
import { appSettings } from './firebaseConfig'
import {
  createLocalCustomer,
  createLocalMessageLog,
  deleteLocalCustomer,
  deleteLocalCustomers,
  mirrorLocalData,
  readLocalCustomers,
  readLocalMessages,
  updateLocalCustomer,
} from '../utils/localDataStore'

const businessId = appSettings.businessId

function getActorFields() {
  const user = auth?.currentUser
  if (!user) return {}

  return {
    createdBy: user.uid,
    createdByEmail: user.email || '',
    createdByName: user.displayName || user.email || 'User',
  }
}

async function incrementUserMetric(field) {
  const uid = auth?.currentUser?.uid
  if (!isFirebaseConfigured || !db || !uid) return

  await updateDoc(doc(db, 'users', uid), {
    [field]: increment(1),
    lastActiveAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }).catch(() => {})
}

async function requireFirebase() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Live sync is not configured yet.')
  }
  await ensureFirebaseSession()
}

function getFirestoreErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Live sync permission denied. Check the app access rules and sign-in settings.'
  }

  return error instanceof Error ? error.message : 'Unable to read live data.'
}

function throwFriendlyFirestoreError(error) {
  throw new Error(getFirestoreErrorMessage(error))
}

function subscribeToCollection(collectionName, callback, fallback = [], onError = () => {}, localType = '') {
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
      if (localType) mirrorLocalData(localType, items)
      callback(items)
    },
    (error) => onError(getFirestoreErrorMessage(error)),
  )
}

export function subscribeCustomers(callback, onError) {
  return subscribeToCollection('customers', callback, readLocalCustomers(), onError, 'customers')
}

export function subscribeMessages(callback, onError) {
  return subscribeToCollection('messages', callback, readLocalMessages(), onError, 'messages')
}

export async function createCustomer(customer) {
  if (!isFirebaseConfigured || !db) {
    return createLocalCustomer(customer)
  }

  await requireFirebase()

  try {
    const actorFields = getActorFields()
    const docRef = await addDoc(collection(db, 'customers'), {
      businessId,
      name: customer.name,
      phone: customer.phone,
      gender: customer.gender || '',
      city: customer.city,
      dob: customer.dob || '',
      age: customer.age ? Number(customer.age) : null,
      address: customer.address || '',
      purchaseDate: customer.purchaseDate,
      totalMessages: 0,
      lastMessageStatus: 'Not Sent',
      ...actorFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    await incrementUserMetric('totalCustomers')

    return { id: docRef.id, ...customer, ...actorFields, totalMessages: 0, lastMessageStatus: 'Not Sent' }
  } catch (error) {
    throwFriendlyFirestoreError(error)
  }
}

export async function createMessageLog({
  customer,
  message,
  templateId,
  status = 'Sent',
  apiResponse = null,
  apiError = '',
  apiMessageId = '',
  apiRecipient = '',
  whatsappTemplateId = '',
  whatsappTemplateName = '',
  whatsappTemplateStatus = '',
  whatsappTemplateCategory = '',
}) {
  if (!isFirebaseConfigured || !db) {
    return createLocalMessageLog({
      customer,
      message,
      templateId,
      status,
      apiResponse,
      apiError,
      apiMessageId,
      apiRecipient,
      whatsappTemplateId,
      whatsappTemplateName,
      whatsappTemplateStatus,
      whatsappTemplateCategory,
    })
  }

  await requireFirebase()

  try {
    const actorFields = getActorFields()
    const messageRef = await addDoc(collection(db, 'messages'), {
      businessId,
      customerId: customer.id,
      customerName: customer.name,
      phone: customer.phone,
      templateId: templateId || null,
      message,
      status,
      apiResponse,
      apiError,
      apiMessageId,
      apiRecipient,
      whatsappTemplateId,
      whatsappTemplateName,
      whatsappTemplateStatus,
      whatsappTemplateCategory,
      ...actorFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    await incrementUserMetric('totalMessages')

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
      apiResponse,
      apiError,
      apiMessageId,
      apiRecipient,
      whatsappTemplateId,
      whatsappTemplateName,
      whatsappTemplateStatus,
      whatsappTemplateCategory,
      ...actorFields,
    }
  } catch (error) {
    throwFriendlyFirestoreError(error)
  }
}

export async function updateCustomer(customerId, customer) {
  if (!isFirebaseConfigured || !db) {
    return updateLocalCustomer(customerId, customer)
  }

  await requireFirebase()

  await updateDoc(doc(db, 'customers', customerId), {
    name: customer.name,
    phone: customer.phone,
    gender: customer.gender || '',
    city: customer.city,
    dob: customer.dob || '',
    age: customer.age ? Number(customer.age) : null,
    address: customer.address || '',
    purchaseDate: customer.purchaseDate,
    updatedBy: auth?.currentUser?.uid || '',
    updatedByEmail: auth?.currentUser?.email || '',
    updatedAt: serverTimestamp(),
  })

  return { id: customerId, ...customer }
}

export async function deleteCustomer(customerId) {
  if (!isFirebaseConfigured || !db) {
    deleteLocalCustomer(customerId)
    return
  }

  await requireFirebase()
  await deleteDoc(doc(db, 'customers', customerId))
}

export async function deleteCustomers(customerIds) {
  if (!isFirebaseConfigured || !db) {
    deleteLocalCustomers(customerIds)
    return
  }

  await requireFirebase()

  for (let index = 0; index < customerIds.length; index += 450) {
    const batch = writeBatch(db)
    customerIds.slice(index, index + 450).forEach((customerId) => {
      batch.delete(doc(db, 'customers', customerId))
    })
    await batch.commit()
  }
}
