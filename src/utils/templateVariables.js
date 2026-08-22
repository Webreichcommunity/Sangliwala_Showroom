import { formatDisplayDate, withCountryCode } from './format'
import { appSettings } from '../services/firebaseConfig'

export const templateVariables = [
  { key: '{{name}}', label: 'Full customer name' },
  { key: '{{firstName}}', label: 'First name only' },
  { key: '{{gender}}', label: 'Customer gender' },
  { key: '{{age}}', label: 'Customer age' },
  { key: '{{phone}}', label: 'WhatsApp number with +91' },
  { key: '{{city}}', label: 'Customer city' },
  { key: '{{address}}', label: 'Customer address' },
  { key: '{{purchaseDate}}', label: 'Purchase date' },
  { key: '{{businessName}}', label: 'Showroom name' },
]

export function getTemplateValues(customer = {}) {
  const name = String(customer.name || '').trim()
  const firstName = name.split(' ')[0] || 'Customer'
  const businessName = appSettings.businessName || 'Sangliwala Showroom'

  return {
    name: name || 'Customer',
    firstName,
    gender: customer.gender || '',
    age: customer.age || '',
    phone: customer.phone ? withCountryCode(customer.phone) : '',
    city: customer.city || '',
    address: customer.address || '',
    purchaseDate: formatDisplayDate(customer.purchaseDate || customer.createdAt),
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
