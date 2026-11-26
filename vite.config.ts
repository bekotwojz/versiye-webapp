import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// BASE_PATH: uygulamanın yayınlandığı alt adres. GitHub Pages için "/versiye-webapp/" (bkz. .github/workflows/deploy.yml).
// Yerelde ve kök adreste yayınlarken boş bırakılır.
export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, '.', '').BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 1200 },
}))
