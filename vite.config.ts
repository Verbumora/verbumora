import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isDev = mode === 'development'
  const env = loadEnv(mode, process.cwd(), '')

  const apiBibleKey =
    env.API_BIBLE_API_KEY ||
    env.API_BIBLE_KEY ||
    env.VITE_API_BIBLE_KEY

  if (isDev && !apiBibleKey) {
    console.warn(
      '\n[vite] WARNING: API_BIBLE_API_KEY is not set in .env.local.\n' +
        '         /api-bible/* requests will return 401 from API.Bible.\n'
    )
  }

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'favicon.svg',
          'logo.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'maskable-icon-512x512.png',
        ],
        manifest: {
          name: 'Verbumora | Daily Scripture & Prayer',
          short_name: 'Verbumora',
          description: 'Daily Scripture and Prayer',
          theme_color: '#123C32',
          background_color: '#F7F3E8',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'maskable-icon-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        },
      }),
    ],
    server: {
      host: true,
      allowedHosts: ["japheth-pro.local"],
      proxy: {
        
        '/api-bible': {
          target: 'https://rest.api.bible',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/api-bible/, ''),
          headers: {
            'api-key': apiBibleKey || '',
            
          },
        },
      },
    },
  }
})