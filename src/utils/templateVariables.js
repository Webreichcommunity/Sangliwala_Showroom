import { formatDisplayDate, getCustomerAge, withCountryCode } from './format'
import { appSettings } from '../services/firebaseConfig'

export const templateVariables = [
  { key: '{{name}}', label: 'Full customer name' },
  { key: '{{firstName}}', label: 'First name only' },
  { key: '{{gender}}', label: 'Customer gender' },
  { key: '{{age}}', label: 'Customer age' },
  { key: '{{dob}}', label: 'Customer DOB' },
  { key: '{{phone}}', label: 'WhatsApp number with +91' },
  { key: '{{city}}', label: 'Customer city' },
  { key: '{{address}}', label: 'Customer address' },
  { key: '{{purchaseDate}}', label: 'Purchase date' },
  { key: '{{businessName}}', label: 'Showroom name' },
]

export function getTemplateValues(customer = {}) {
  const safeCustomer = customer || {}
  const name = String(safeCustomer.name || '').trim()
  const firstName = name.split(' ')[0] || 'Customer'
  const businessName = appSettings.businessName || 'Sangliwala Showroom'

  return {
    name: name || 'Customer',
    firstName,
    gender: safeCustomer.gender || '',
    age: getCustomerAge(safeCustomer) ?? '',
    dob: formatDisplayDate(safeCustomer.dob),
    phone: safeCustomer.phone ? withCountryCode(safeCustomer.phone) : '',
    city: safeCustomer.city || '',
    address: safeCustomer.address || '',
    purchaseDate: formatDisplayDate(safeCustomer.purchaseDate || safeCustomer.createdAt),
    businessName,
  }
}

export function renderMessageTemplate(template, customer) {
  const values = getTemplateValues(customer)

  return String(template || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key) => {
    const value = values[key]
    return value === undefined || value === null ? match : String(value)
  })
}
