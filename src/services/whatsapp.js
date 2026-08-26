import { compactPhone } from '../utils/format'

function getWhatsAppPhone(phone) {
  const cleanPhone = compactPhone(phone)
  return `91${cleanPhone}`
}

function toWellFormedText(value) {
  const text = String(value || '')
  if (typeof text.toWellFormed === 'function') return text.toWellFormed()

  let result = ''
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)

    if (code >= 0xD800 && code <= 0xDBFF) {
      const nextCode = text.charCodeAt(index + 1)
      if (nextCode >= 0xDC00 && nextCode <= 0xDFFF) {
        result += text[index] + text[index + 1]
        index += 1
      } else {
        result += '\uFFFD'
      }
      continue
    }

    if (code >= 0xDC00 && code <= 0xDFFF) {
      result += '\uFFFD'
      continue
    }

    result += text[index]
  }

  return result
}

function encodeWhatsAppMessage(message) {
  return encodeURIComponent(toWellFormedText(message).normalize('NFC'))
}

export function buildWhatsAppUrl(phone, message) {
  const encodedMessage = encodeWhatsAppMessage(message)
  return `https://wa.me/${getWhatsAppPhone(phone)}?text=${encodedMessage}`
}

export function buildWhatsAppAppUrl(phone, message) {
  const encodedMessage = encodeWhatsAppMessage(message)
  return `whatsapp://send?phone=${getWhatsAppPhone(phone)}&text=${encodedMessage}`
}

export function openWhatsAppMessage(phone, message) {
  const webUrl = buildWhatsAppUrl(phone, message)

  window.location.assign(webUrl)

  return webUrl
}
