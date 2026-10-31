import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import sendWhatsAppHandler from './api/send-whatsapp.js'

function applyServerEnv(env) {
  const serverEnvKeys = [
    'WHATSAPP_API_URL',
    'WHATSAPP_API_KEY',
    'WHATSAPP_LANGUAGE',
    'WHATSAPP_TEMPLATE_NAME',
    'WHATSAPP_REJECT_UNAUTHORIZED',
    'VITE_WHATSAPP_TEMPLATE_NAME',
    'VITE_WHATSAPP_LANGUAGE',
  ]

  serverEnvKeys.forEach((key) => {
    if (env[key] && !process.env[key]) process.env[key] = env[key]
  })
}

function decorateResponse(res) {
  res.status = (statusCode) => {
    res.statusCode = statusCode
    return res
  }
  res.json = (payload) => {
    if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify(payload))
  }
  res.send = (payload) => {
    if (Buffer.isBuffer(payload) || typeof payload === 'string') {
      res.end(payload)
      return
    }
    res.json(payload)
  }
}

function localApiPlugin(env) {
  return {
    name: 'sangliwala-local-api',
    configureServer(server) {
      applyServerEnv(env)
      server.middlewares.use('/api/send-whatsapp', async (req, res) => {
        decorateResponse(res)
        try {
          await sendWhatsAppHandler(req, res)
        } catch (error) {
          if (!res.headersSent) {
            res.statusCode = 502
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
          }
          res.end(JSON.stringify({
            message: error instanceof Error ? error.message : 'Unable to reach WhatsApp API.',
          }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    envPrefix: ['VITE_'],
    plugins: [
      react(),
      localApiPlugin(env),
      VitePWA({
        selfDestroying: true,
        injectRegister: false,
        registerType: 'autoUpdate',
        includeAssets: ['logo.PNG', 'brand.png'],
        manifest: {
          name: 'Sangliwala Showroom',
          short_name: 'Sangliwala',
          description: 'Customer management and WhatsApp follow-up app for Sangliwala Showroom.',
          theme_color: '#E11D2E',
          background_color: '#F5F5F7',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: '/',
          icons: [
            {
              src: '/logo.PNG',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any maskable',
            },
            {
              src: '/logo.PNG',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
        },
      }),
    ],
    build: {
      chunkSizeWarningLimit: 1000,
    },
  }
})
