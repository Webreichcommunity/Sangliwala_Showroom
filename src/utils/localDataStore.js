const keys = {
  customers: 'sangliwalaLocalCustomers',
  messages: 'sangliwalaLocalMessages',
  users: 'sangliwalaLocalUsers',
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]')
  } catch {
    return []
  }
}

function write(key, items) {
  localStorage.setItem(key, JSON.stringify(items, (_field, value) => {
    if (typeof value?.toDate === 'function') {
      return value.toDate().toISOString()
    }
    return value
  }))
  window.dispatchEvent(new CustomEvent('sangliwala-local-data'))
  return items
}

function stamp() {
  return new Date().toISOString()
}

function id(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function readLocalCustomers() {
  return read(keys.customers)
}

export function readLocalMessages() {
  return read(keys.messages)
}

export function readLocalUsers() {
  return read(keys.users).filter((user) => !user.deletedAt)
}

export function mirrorLocalData(type, items) {
  if (!keys[type]) return
  write(keys[type], items)
}

export function createLocalCustomer(customer) {
  const nextCustomer = {
    ...customer,
    id: id('customer'),
    totalMessages: 0,
    lastMessageStatus: 'Not Sent',
    createdAt: stamp(),
    updatedAt: stamp(),
  }
  write(keys.customers, [nextCustomer, ...readLocalCustomers()])
  return nextCustomer
}

export function updateLocalCustomer(customerId, customer) {
  const nextCustomer = { ...customer, id: customerId, updatedAt: stamp() }
  write(
    keys.customers,
    readLocalCustomers().map((item) => (item.id === customerId ? { ...item, ...nextCustomer } : item)),
  )
  return nextCustomer
}

export function deleteLocalCustomer(customerId) {
  write(keys.customers, readLocalCustomers().filter((customer) => customer.id !== customerId))
}

export function deleteLocalCustomers(customerIds) {
  const ids = new Set(customerIds)
  write(keys.customers, readLocalCustomers().filter((customer) => !ids.has(customer.id)))
}

export function createLocalMessageLog({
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
  const nextMessage = {
    id: id('message'),
    customerId: customer.id,
    customerName: customer.name,
    phone: customer.phone,
    templateId: templateId || '',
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
    createdAt: stamp(),
    updatedAt: stamp(),
  }
  write(keys.messages, [nextMessage, ...readLocalMessages()])
  write(
    keys.customers,
    readLocalCustomers().map((item) =>
      item.id === customer.id
        ? {
            ...item,
            totalMessages: Number(item.totalMessages || 0) + 1,
            lastMessageStatus: status,
            updatedAt: stamp(),
          }
        : item,
    ),
  )
  return nextMessage
}
