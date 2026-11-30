import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import type { ViteDevServer } from 'vite'
import type { IncomingMessage, ServerResponse } from 'http'

const rewriteBase = () => ({
  name: 'rewrite-base',
  configureServer(server: ViteDevServer) {
    server.middlewares.use((req: IncomingMessage, _res: ServerResponse, next: () => void) => {
      if (req.url === '/MyLibrary' || req.url?.startsWith('/MyLibrary?')) {
        req.url = '/MyLibrary/'
      }
      next()
    })
  }
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), rewriteBase()],
  base: '/MyLibrary/',
  server: {
    host: '0.0.0.0',
    port: 5174
  },
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version)
    }
})
