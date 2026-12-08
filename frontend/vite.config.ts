import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo, Vite reenvía /v1 a la API: navegador, frontend y API comparten origen y no
// hace falta CORS para la cabecera Authorization (como hará el proxy de entrada en Compose).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/v1': 'http://localhost:3000',
    },
  },
})
