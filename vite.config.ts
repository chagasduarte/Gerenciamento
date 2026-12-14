import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Mesma origem para o cookie de sessão e o redirect do OAuth.
    proxy: { '/api': 'http://localhost:5121' },
  },
})
