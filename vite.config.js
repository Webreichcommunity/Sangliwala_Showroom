import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  envPrefix: ['VITE_', 'WHATSAPP_'],
  plugins: [
    react(),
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
  server: {
    proxy: {
      '/whatsapp-api': {
        target: 'https://45.114.141.55',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/whatsapp-api/, '/api'),
      },
    },
  },
})
