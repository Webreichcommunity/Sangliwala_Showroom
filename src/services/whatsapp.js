import { compactPhone } from '../utils/format'

export function buildWhatsAppUrl(phone, message) {
  const cleanPhone = compactPhone(phone)
  const encodedMessage = encodeURIComponent(message || '')
  return `https://api.whatsapp.com/send/?phone=91${cleanPhone}&text=${encodedMessage}&type=phone_number&app_absent=0`
}

export function openWhatsAppMessage(phone, message) {
  const url = buildWhatsAppUrl(phone, message)
  window.open(url, '_blank', 'noopener,noreferrer')
  return url
}
