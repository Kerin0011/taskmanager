// Configuracion de Vite para la aplicacion cliente.
// El plugin de Tailwind se encarga de procesar las clases y generar CSS.
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    tailwindcss(),
  ],
})