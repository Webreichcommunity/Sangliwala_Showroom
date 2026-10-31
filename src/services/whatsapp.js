import { compactPhone } from '../utils/format'

const fallbackTemplateName = 'whatsaap_daily_msg'
const fallbackLanguage = 'en'
const whatsappGroupLink = import.meta.env.VITE_WHATSAPP_GROUP_LINK
  || 'https://chat.whatsapp.com/KchNwHxzHCO23XdR0ReNBL?s=cl&p=a&mlu=4'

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
      whatsappGroupLink,
      '',
      'Sangliwala Showroom – लग्नाच्या बस्त्याचे माहेरघर ❤️',
    ].join('\n'),
    parameters: [],
  },
  {
    id: '931056939770609',
    name: 'daily_message',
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
      '{{1}}',
      '',
      'Sangliwala Showroom – लग्नाच्या बस्त्याचे माहेरघर ❤️',
    ].join('\n'),
    parameters: [whatsappGroupLink],
  },
]

export function getApprovedWhatsappTemplate(templateName = fallbackTemplateName) {
  return approvedWhatsappTemplates.find((template) => template.name === templateName)
    || approvedWhatsappTemplates.find((template) => template.name === fallbackTemplateName)
    || approvedWhatsappTemplates[0]
}

const defaultWhatsappTemplate = getApprovedWhatsappTemplate(
  import.meta.env.VITE_WHATSAPP_TEMPLATE_NAME || fallbackTemplateName,
)

export const whatsappApiConfig = {
  url: '/api/send-whatsapp',
  templateName: defaultWhatsappTemplate.name,
  language: import.meta.env.VITE_WHATSAPP_LANGUAGE || defaultWhatsappTemplate.language || fallbackLanguage,
  templateId: defaultWhatsappTemplate.id,
  templateStatus: defaultWhatsappTemplate.status,
  templateCategory: defaultWhatsappTemplate.category,
  registeredNumber: '+91 96377 64949',
  parameters: defaultWhatsappTemplate.parameters,
}

export const usesWhatsAppServerProxy = true
export const isWhatsAppApiConfigured = Boolean(whatsappApiConfig.templateName && whatsappApiConfig.language)

class WhatsAppApiError extends Error {
  constructor(message, details = {}) {
    super(message)
    this.name = 'WhatsAppApiError'
    this.details = details
  }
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
  return data.message || data.msg || data.error || data.status || data.result || fallback
}

function isApiFailure(data) {
  if (typeof data === 'string') return /error|exception|failed|invalid|object reference/i.test(data)
  if (!data || typeof data !== 'object') return false

  const status = String(data.status || data.success || data.result || '').toLowerCase()
  const hasError = Array.isArray(data.error) ? data.error.length > 0 : Boolean(data.error)
  return status.includes('fail') || status === 'false' || status === '0' || hasError
}

function getApiMessageId(data) {
  if (!data || typeof data !== 'object') return ''
  if (Array.isArray(data.messages) && data.messages.length) return data.messages[0]?.id || ''
  if (data.message && typeof data.message === 'object') return data.message.id || data.message.messageId || ''
  return data.id || data.messageId || data.msgId || data.responseId || ''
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

export async function sendWhatsAppMessage({
  phone,
  templateName = whatsappApiConfig.templateName,
  signal,
} = {}) {
  if (!isWhatsAppApiConfigured) {
    throw new Error('WhatsApp API is not configured. Add the message name and language in .env.')
  }

  const selectedTemplate = getApprovedWhatsappTemplate(templateName)
  const selectedLanguage = selectedTemplate.language || whatsappApiConfig.language
  const mobileNumber = getWhatsAppPhone(phone)
  if (mobileNumber.length !== 12) {
    throw new Error('Enter a valid 10 digit WhatsApp number before sending.')
  }

  const response = await fetch(whatsappApiConfig.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      mobileNumber,
      templateName: selectedTemplate.name,
      language: selectedLanguage,
      parameters: selectedTemplate.parameters,
    }),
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

  return {
    mobileNumber,
    templateId: selectedTemplate.id,
    templateName: selectedTemplate.name,
    language: selectedLanguage,
    message: `WhatsApp API template sent: ${selectedTemplate.name} (${selectedLanguage})`,
    messageId: getApiMessageId(data),
    status: 'Sent',
    templateStatus: selectedTemplate.status,
    templateCategory: selectedTemplate.category,
    data,
  }
}
