import { compactPhone } from '../utils/format'

const fallbackTemplateName = 'whatsaap_daily_msg'
const fallbackLanguage = 'en'

export const whatsappApiConfig = {
  url: import.meta.env.VITE_WHATSAPP_API_URL || import.meta.env.WHATSAPP_API_URL || '/api/send-whatsapp',
  apiKey: import.meta.env.DEV ? import.meta.env.VITE_WHATSAPP_API_KEY || import.meta.env.WHATSAPP_API_KEY || '' : '',
  templateName: import.meta.env.VITE_WHATSAPP_TEMPLATE_NAME || fallbackTemplateName,
  language: import.meta.env.VITE_WHATSAPP_LANGUAGE || fallbackLanguage,
}

export const usesWhatsAppServerProxy = !import.meta.env.DEV
export const isWhatsAppApiConfigured = usesWhatsAppServerProxy
  || Boolean(whatsappApiConfig.url && whatsappApiConfig.apiKey)

export const approvedWhatsappTemplates = [
  {
    id: '1009928718278789',
    name: 'whatsaap_daily_msg',
    language: 'en',
    status: 'APPROVED',
    category: 'MARKETING',
    content: [
      'Sangliwala Showroom के साथ जुड़ने के लिए आपका दिल से धन्यवाद! ❤️',
      '',
      'अब हमारे WhatsApp Group से जुड़िए और पाएं:',
      '✨ Latest Stock Updates',
      '🔥 Exclusive Offers',
      '👗 New Collection की जानकारी',
      '📢 सभी Special Updates सबसे पहले',
      '',
      '👇 अभी हमारे WhatsApp Group से जुड़ें:',
      'https://chat.whatsapp.com/KchNwHxzHCO23XdR0ReNBL?s=cl&p=a&mlu=4',
      '',
      'Sangliwala Showroom – लग्नाच्या बस्त्याचे माहेरघर ❤️',
    ].join('\n'),
    parameters: [],
  },
  {
    id: '934150796300758',
    name: 'followers_offer',
    language: 'en',
    status: 'APPROVED',
    category: 'MARKETING',
    content: 'Follow our new page and get 20% off\nhttps://www.instagram.com/sangliwalashowroom_akola?igsh=MTZ6NXFkdHN4aHVvcg==',
    parameters: [],
  },
  {
    id: '1369751511699027',
    name: 'monsoon_sale',
    language: 'en',
    status: 'APPROVED',
    category: 'MARKETING',
    content: 'Monsoon Sale Coming Soon Follow our new instagram page and get flat 20% off',
    parameters: [],
  },
]

export function getApprovedWhatsappTemplate(templateName = whatsappApiConfig.templateName) {
  return approvedWhatsappTemplates.find((template) => template.name === templateName)
    || approvedWhatsappTemplates.find((template) => template.name === fallbackTemplateName)
    || approvedWhatsappTemplates[0]
}

export const approvedWhatsappTemplate = getApprovedWhatsappTemplate()

class WhatsAppApiError extends Error {
  constructor(message, details = {}) {
    super(message)
    this.name = 'WhatsAppApiError'
    this.details = details
  }
}

function getRequestUrl() {
  if (usesWhatsAppServerProxy) {
    return '/api/send-whatsapp'
  }

  if (import.meta.env.DEV && whatsappApiConfig.url.startsWith('https://45.114.141.55/api/')) {
    return whatsappApiConfig.url.replace('https://45.114.141.55/api', '/whatsapp-api')
  }

  return whatsappApiConfig.url
}

function shouldUseServerProxy() {
  return getRequestUrl() === '/api/send-whatsapp'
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
  language = '',
  signal,
} = {}) {
  if (!isWhatsAppApiConfigured) {
    throw new Error('WhatsApp API is not configured. Add the API URL and key in .env.')
  }

  const selectedTemplate = getApprovedWhatsappTemplate(templateName)
  const selectedLanguage = language || selectedTemplate.language || whatsappApiConfig.language
  const mobileNumber = getWhatsAppPhone(phone)
  if (mobileNumber.length !== 12) {
    throw new Error('Enter a valid 10 digit WhatsApp number before sending.')
  }

  const payload = new FormData()
  payload.set('apikey_wp', whatsappApiConfig.apiKey)
  payload.set('MobileNumber', mobileNumber)
  payload.set('TemplateName', selectedTemplate.name)
  payload.set('language', selectedLanguage)

  const response = shouldUseServerProxy()
    ? await fetch(getRequestUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mobileNumber,
          templateName: selectedTemplate.name,
          language: selectedLanguage,
        }),
        signal,
      })
    : await fetch(getRequestUrl(), {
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
        templateName: selectedTemplate.name,
        language: selectedLanguage,
        statusCode: response.status,
      },
    )
  }

  const apiMessage = getApiMessage(data)
  if (!apiMessage?.id) {
    throw new WhatsAppApiError('WhatsApp API did not return a message id. Message send was not confirmed.', {
      data,
      mobileNumber,
      templateName: selectedTemplate.name,
      language: selectedLanguage,
      statusCode: response.status,
    })
  }

  return {
    mobileNumber,
    templateId: selectedTemplate.id,
    templateName: selectedTemplate.name,
    language: selectedLanguage,
    message: `WhatsApp API template sent: ${selectedTemplate.name} (${selectedLanguage})`,
    messageId: apiMessage.id,
    status: 'Sent',
    templateStatus: selectedTemplate.status,
    templateCategory: selectedTemplate.category,
    data,
  }
}
