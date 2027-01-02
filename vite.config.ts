import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { offline } from './offline.ts'
export default defineConfig({
  // Relative, so the app also works in a subfolder such as GitHub Pages.
  base: './',
  plugins: [react(), tailwindcss(), offline()],
  // Own ports, because Tutor Dashboard uses 5173. Strict: fail instead of moving to another port, since saved data belongs to one address.
  server: { port: 5280, strictPort: true },
  preview: { port: 5281, strictPort: true },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
