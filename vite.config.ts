import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(() => {
  const appSurface = (process.env.VITE_APP_SURFACE || 'all').toLowerCase()

  return {
    plugins: [
      tailwindcss(),
      react(),
      {
        name: 'spa-fallback-generator',
        closeBundle() {
          const distDir = path.resolve(import.meta.dirname, 'dist')
          const indexHtml = path.join(distDir, 'index.html')
          if (fs.existsSync(indexHtml)) {
            // Cloudflare Pages serves SPA fallback (HTTP 200) when 404.html is absent.
            fs.copyFileSync(indexHtml, path.join(distDir, '200.html'))
          }
        },
      },
      VitePWA({
        disable: appSurface === 'admin',
        registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons.svg'],
      manifest: {
        name: 'Skincluv Sintesis',
        short_name: 'Skincluv',
        description: 'Pre-check kepatuhan naskah promosi kosmetik (Anti-AHR & PerBPOM) dan cek bentrok bahan INCI',
        theme_color: '#1f9d97',
        background_color: '#F8FAFC',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        globIgnores: ['**/wasm/**', '**/models/**'],
        navigateFallbackDenylist: [/^\/admin(?:\/|$)/, /^\/auth\/callback(?:\/|$)/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: {
    host: true,
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) {
            return 'vendor'
          }
          if (id.includes('node_modules/@supabase')) {
            return 'supabase'
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons'
          }
          if (id.includes('node_modules/@mediapipe')) {
            return 'vision-ai'
          }
        },
      },
    },
  },
  }
})
