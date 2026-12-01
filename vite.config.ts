import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: funciona igual en GitHub Pages (/coop/) que en local.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
