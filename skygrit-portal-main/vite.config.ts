import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'

const REQUIRED = ['VITE_API_URL', 'VITE_SUPPORT_EMAIL', 'VITE_SUPPORT_PHONE', 'VITE_SUPPORT_WHATSAPP', 'VITE_SUPPORT_ADDRESS']

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.')
  const missing = REQUIRED.filter((name) => !env[name]?.trim())
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env, or set them on the host.`)

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
  }
})
