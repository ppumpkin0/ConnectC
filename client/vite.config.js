import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dev server config.
// The proxy forwards any request starting with /api to the Express server on port 3001.
// To the browser, React and the API look like the SAME origin (localhost:5173), so:
//   - no CORS setup is needed in development
//   - the session cookie works the same way it will in production, where Express serves
//     both the built React app and the API from one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
