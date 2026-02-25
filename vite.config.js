import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

export default defineConfig({
  plugins: [
    react({ jsxRuntime: 'automatic' }),
    nodePolyfills({
      include: ['buffer', 'process', 'crypto', 'stream'],
      globals: { Buffer: true, global: true, process: true },
    }),
  ],
  define: { 'process.env': {} },
  server: {
    watch: { usePolling: true, interval: 1000 },
    cors: true,
    allowedHosts: true,
  },
})
