import { compactPhone } from '../utils/format'

export const whatsappApiConfig = {
  url: import.meta.env.VITE_WHATSAPP_API_URL || '',
  apiKey: import.meta.env.VITE_WHATSAPP_API_KEY || '',
  templateName: import.meta.env.VITE_WHATSAPP_TEMPLATE_NAME || 'followers_offer',
  language: import.meta.env.VITE_WHATSAPP_LANGUAGE || 'en',
}

export const isWhatsAppApiConfigured = Boolean(whatsappApiConfig.url && whatsappApiConfig.apiKey)

export const approvedWhatsappTemplate = {
  id: '934150796300758',
  name: whatsappApiConfig.templateName,
  language: whatsappApiConfig.language,
  status: 'APPROVED',
  category: 'MARKETING',
  content: 'Follow our new page and get 20% off\nhttps://www.instagram.com/sangliwalashowroom_akola?igsh=MTZ6NXFkdHN4aHVvcg==',
  parameters: [],
}

class WhatsAppApiError extends Error {
  constructor(message, details = {}) {
    super(message)
    this.name = 'WhatsAppApiError'
    this.details = details
  }
}

function getRequestUrl() {
  if (import.meta.env.DEV && whatsappApiConfig.url.startsWith('https://45.114.141.55/api/')) {
    return whatsappApiConfig.url.replace('https://45.114.141.55/api', '/whatsapp-api')
  }

  return whatsappApiConfig.url
}

function getWhatsAppPhone(phone) {
  const cleanPhone = compactPhone(phone)
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw new Error('Enter a valid Indian WhatsApp mobile number before sending.')
  }
  return `91${cleanPhone}`
}

function getApiResultMessage(data, fallback) {
  if (typeof data === 'string' && data.trim()) return data
  if (!data || typeof data !== 'object') return fallback
  if (Array.isArray(data.error) && data.error.length) {
    const firstError = data.error[0]?.error || data.error[0]
    const message = firstError?.message || JSON.stringify(data.error[0])
    const trace = firstError?.fbtrace_id ? ` fbtrace_id: ${firstError.fbtrace_id}` : ''
    const mobile = firstError?.mobileNo ? ` MobileNumber: ${firstError.mobileNo}` : ''
    return `${message}${mobile}${trace}`
  }
  return data.message || data.msg || data.error || data.status || fallback
}

function isApiFailure(data) {
  if (typeof data === 'string') return /error|exception|failed|invalid|object reference/i.test(data)
  if (!data || typeof data !== 'object') return false
  const status = String(data.status || data.success || data.result || '').toLowerCase()
  return status.includes('fail') || status === 'false' || status === '0' || Boolean(data.error)
}

function getApiMessage(data) {
  if (Array.isArray(data?.messages) && data.messages.length) return data.messages[0]
  if (data?.message && typeof data.message === 'object') return data.message
  return null
}

async function readApiResponse(response) {
  const text = await response.text()
  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export async function sendWhatsAppTemplate({
  phone,
  templateName = whatsappApiConfig.templateName,
  language = whatsappApiConfig.language,
  signal,
} = {}) {
  if (!isWhatsAppApiConfigured) {
    throw new Error('WhatsApp API is not configured. Add the API URL and key in .env.')
  }

  const mobileNumber = getWhatsAppPhone(phone)
  if (mobileNumber.length !== 12) {
    throw new Error('Enter a valid 10 digit WhatsApp number before sending.')
  }

  const payload = new FormData()
  payload.set('apikey_wp', whatsappApiConfig.apiKey)
  payload.set('MobileNumber', mobileNumber)
  payload.set('TemplateName', templateName)
  payload.set('language', language)

  const response = await fetch(getRequestUrl(), {
    method: 'POST',
    body: payload,
    signal,
  })
  const data = await readApiResponse(response)

  if (!response.ok || isApiFailure(data)) {
    throw new WhatsAppApiError(
      getApiResultMessage(data, `WhatsApp API failed with status ${response.status}.`),
      {
        data,
        mobileNumber,
        templateName,
        language,
        statusCode: response.status,
      },
    )
  }

  const apiMessage = getApiMessage(data)
  if (!apiMessage?.id) {
    throw new WhatsAppApiError('WhatsApp API did not return a message id. Message send was not confirmed.', {
      data,
      mobileNumber,
      templateName,
      language,
      statusCode: response.status,
    })
  }

  return {
    mobileNumber,
    templateId: approvedWhatsappTemplate.id,
    templateName,
    language,
    message: `WhatsApp API template sent: ${templateName} (${language})`,
    messageId: apiMessage.id,
    status: 'Sent',
    templateStatus: approvedWhatsappTemplate.status,
    templateCategory: approvedWhatsappTemplate.category,
    data,
  }
}
