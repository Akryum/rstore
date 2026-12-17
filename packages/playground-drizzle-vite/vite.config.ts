import { rstoreDrizzle } from '@rstore/drizzle/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue(),
    rstoreDrizzle({ ws: true }),
  ],
  server: {
    // Forward the REST API and the realtime WebSocket to the Node server.
    proxy: {
      '/api': { target: 'http://localhost:3000', ws: true },
    },
  },
})
