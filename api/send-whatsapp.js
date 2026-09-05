import https from 'node:https'

const defaultApiUrl = 'https://45.114.141.55/api/sendwb'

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

  return new Promise((resolve, reject) => {
    const request = https.request(
      {
        method: 'POST',
        hostname: target.hostname,
        port: target.port || 443,
        path: `${target.pathname}${target.search}`,
        headers,
        rejectUnauthorized: process.env.WHATSAPP_REJECT_UNAUTHORIZED === 'true',
        servername: target.hostname,
      },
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
    request.write(body)
    request.end()
  })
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

    if (!apiKey) {
      sendJson(res, 500, { message: 'WhatsApp API key is not configured on the server.' })
      return
    }

    if (!body?.mobileNumber || !body?.templateName || !body?.language) {
      sendJson(res, 400, { message: 'Mobile number, template name, and language are required.' })
      return
    }

    const apiResponse = await postToWhatsAppApi(apiUrl, {
      apikey_wp: apiKey,
      MobileNumber: body.mobileNumber,
      TemplateName: body.templateName,
      language: body.language,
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
