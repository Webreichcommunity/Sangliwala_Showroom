export function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(-10)
  if (digits.length <= 5) return digits
  return `${digits.slice(0, 5)} ${digits.slice(5)}`
}

export function compactPhone(value) {
  return String(value || '').replace(/\D/g, '').slice(-10)
}

export function withCountryCode(value) {
  const phone = compactPhone(value)
  return phone ? `+91 ${formatPhone(phone)}` : '+91'
}

export function getTodayInputValue() {
  return new Date().toISOString().slice(0, 10)
}

export function formatDisplayDate(value) {
  if (!value) return '-'
  const rawValue = typeof value?.toDate === 'function' ? value.toDate() : value
  const date = rawValue instanceof Date
    ? rawValue
    : new Date(String(rawValue).includes('T') ? rawValue : `${rawValue}T00:00:00`)

  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function toComparableDate(value) {
  if (!value) return ''
  const rawValue = typeof value?.toDate === 'function' ? value.toDate() : value
  const date = rawValue instanceof Date
    ? rawValue
    : new Date(String(rawValue).includes('T') ? rawValue : `${rawValue}T00:00:00`)

  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export function getAgeGroup(age) {
  const value = Number(age)
  if (Number.isNaN(value)) return 'All Ages'
  if (value < 18) return 'Below 18'
  if (value <= 25) return '18-25'
  if (value <= 35) return '26-35'
  if (value <= 45) return '36-45'
  if (value <= 60) return '46-60'
  return '60+'
}

export function calculateAge(dob) {
  const date = toComparableDate(dob)
  if (!date) return null

  const today = new Date()
  const birthDate = new Date(`${date}T00:00:00`)
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1
  }

  return age >= 0 ? age : null
}

export function getCustomerAge(customer = {}) {
  const dobAge = calculateAge(customer.dob)
  if (dobAge !== null) return dobAge

  const value = Number(customer.age)
  return Number.isNaN(value) ? null : value
}
