import { compactPhone } from '../utils/format'

export function buildWhatsAppUrl(phone, message) {
  const cleanPhone = compactPhone(phone)
  const encodedMessage = encodeURIComponent(message || '')
  return `https://api.whatsapp.com/send/?phone=91${cleanPhone}&text=${encodedMessage}&type=phone_number&app_absent=0`
}

export function buildWhatsAppAppUrl(phone, message) {
  const cleanPhone = compactPhone(phone)
  const encodedMessage = encodeURIComponent(message || '')
  return `whatsapp://send?phone=91${cleanPhone}&text=${encodedMessage}`
}

export function openWhatsAppMessage(phone, message) {
  const appUrl = buildWhatsAppAppUrl(phone, message)
  const webUrl = buildWhatsAppUrl(phone, message)

  window.location.href = appUrl

  window.setTimeout(() => {
    if (document.visibilityState === 'visible') {
      window.location.href = webUrl
    }
  }, 900)

  return webUrl
}
