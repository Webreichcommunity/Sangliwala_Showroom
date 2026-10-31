import https from 'node:https'
import net from 'node:net'

const defaultApiUrl = 'https://45.114.141.55/api/sendwb'
const defaultTemplateName = 'whatsaap_daily_msg'
const defaultLanguage = 'en'

function sendJson(res, statusCode, payload) {
  res.setHeader('Cache-Control', 'no-store')
  res.status(statusCode).json(payload)
}

function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body)
  if (typeof req.body === 'string' && req.body.trim()) {
    return Promise.resolve(JSON.parse(req.body))
  }

  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      if (!text.trim()) {
        resolve({})
        return
      }

      try {
        resolve(JSON.parse(text))
      } catch (error) {
        reject(error)
      }
    })
    req.on('error', reject)
  })
}

function buildMultipartPayload(fields) {
  const boundary = `----sangliwala-${Date.now().toString(16)}`
  const chunks = Object.entries(fields).map(([name, value]) => Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${String(value)}\r\n`,
    'utf8',
  ))
  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'))

  const body = Buffer.concat(chunks)
  return {
    body,
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': body.length,
    },
  }
}

function postToWhatsAppApi(url, fields) {
  const target = new URL(url)
  const { body, headers } = buildMultipartPayload(fields)
  const requestOptions = {
    method: 'POST',
    hostname: target.hostname,
    port: target.port || 443,
    path: `${target.pathname}${target.search}`,
    headers: {
      ...headers,
      Accept: 'application/json, text/plain, */*',
      'User-Agent': 'Sangliwala-Showroom/1.0',
    },
    rejectUnauthorized: process.env.WHATSAPP_REJECT_UNAUTHORIZED === 'true',
  }

  if (!net.isIP(target.hostname)) {
    requestOptions.servername = target.hostname
  }

  return new Promise((resolve, reject) => {
    const request = https.request(
      requestOptions,
      (response) => {
        const responseChunks = []
        response.on('data', (chunk) => responseChunks.push(chunk))
        response.on('end', () => {
          resolve({
            body: Buffer.concat(responseChunks).toString('utf8'),
            contentType: response.headers['content-type'] || '',
            statusCode: response.statusCode || 502,
          })
        })
      },
    )

    request.on('error', reject)
    request.setTimeout(30000, () => {
      request.destroy(new Error('WhatsApp API request timed out.'))
    })
    request.write(body)
    request.end()
  })
}

function normalizeMobileNumber(value) {
  const phone = String(value || '').replace(/\D/g, '').slice(-10)
  if (!/^[6-9]\d{9}$/.test(phone)) {
    throw new Error('Enter a valid Indian WhatsApp mobile number before sending.')
  }
  return `91${phone}`
}

function collectTemplateParameters(body) {
  const providedParams = {}

  if (body?.params && typeof body.params === 'object' && !Array.isArray(body.params)) {
    Object.entries(body.params).forEach(([key, value]) => {
      if (/^param_v\d{1,2}$/.test(key) && value) providedParams[key] = value
    })
  }

  if (Array.isArray(body?.parameters)) {
    body.parameters.slice(0, 10).forEach((value, index) => {
      if (value) providedParams[`param_v${index + 1}`] = value
    })
  }

  for (let index = 1; index <= 10; index += 1) {
    const key = `param_v${index}`
    if (body?.[key]) providedParams[key] = body[key]
  }

  return providedParams
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS')
    res.status(204).end()
    return
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS')
    sendJson(res, 405, { message: 'Method not allowed.' })
    return
  }

  try {
    const apiUrl = process.env.WHATSAPP_API_URL || process.env.VITE_WHATSAPP_API_URL || defaultApiUrl
    const apiKey = process.env.WHATSAPP_API_KEY || process.env.VITE_WHATSAPP_API_KEY
    const body = await parseJsonBody(req)
    const templateName = body?.templateName || process.env.WHATSAPP_TEMPLATE_NAME || process.env.VITE_WHATSAPP_TEMPLATE_NAME || defaultTemplateName
    const language = body?.language || process.env.WHATSAPP_LANGUAGE || process.env.VITE_WHATSAPP_LANGUAGE || defaultLanguage
    const templateParameters = collectTemplateParameters(body)

    if (!apiKey) {
      sendJson(res, 500, { message: 'WhatsApp API key is not configured on the server.' })
      return
    }

    if (!body?.mobileNumber) {
      sendJson(res, 400, { message: 'Mobile number is required.' })
      return
    }

    let mobileNumber = ''
    try {
      mobileNumber = normalizeMobileNumber(body.mobileNumber)
    } catch (error) {
      sendJson(res, 400, {
        message: error instanceof Error ? error.message : 'Invalid mobile number.',
      })
      return
    }

    const apiResponse = await postToWhatsAppApi(apiUrl, {
      apikey_wp: apiKey,
      MobileNumber: mobileNumber,
      TemplateName: templateName,
      language,
      ...templateParameters,
    })

    res.status(apiResponse.statusCode)
    res.setHeader('Cache-Control', 'no-store')
    if (apiResponse.contentType) {
      res.setHeader('Content-Type', apiResponse.contentType)
    }
    res.send(apiResponse.body)
  } catch (error) {
    sendJson(res, 502, {
      message: error instanceof Error ? error.message : 'Unable to reach WhatsApp API.',
    })
  }
}
