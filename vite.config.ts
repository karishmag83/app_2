import fs from "fs"
import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import type { ViteDevServer } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'
import { IncomingMessage, ServerResponse } from 'http'
import { AAMBAT, AAMBAT_IMAGES } from './src/data/aambat'

const designSystemStatic = () => ({
  name: 'design-system-static',
  configureServer(server: ViteDevServer) {
    server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
      if (!req.url) return next()
      if (!req.url.startsWith('/DesignSystem')) return next()

      const urlPath = req.url.split('?')[0] || ''
      const relativePath = urlPath.replace(/^\/DesignSystem\/?/, '')
      const basePath = path.resolve(__dirname, 'public/DesignSystem')

      let filePath = path.resolve(basePath, relativePath)

      if (relativePath === '' || urlPath.endsWith('/')) {
        filePath = path.resolve(basePath, 'index.html')
      }

      if (fs.existsSync(filePath)) {
        const ext = path.extname(filePath)
        if (ext === '.html') res.setHeader('Content-Type', 'text/html')
        if (ext === '.js') res.setHeader('Content-Type', 'application/javascript')
        if (ext === '.css') res.setHeader('Content-Type', 'text/css')
        if (ext === '.svg') res.setHeader('Content-Type', 'image/svg+xml')
        if (ext === '.ico') res.setHeader('Content-Type', 'image/x-icon')
        if (ext === '.txt') res.setHeader('Content-Type', 'text/plain')
        res.end(fs.readFileSync(filePath))
        return
      }

      next()
    })
  }
})

const SITE_URL = 'https://karishmagawali.netlify.app'

/**
 * Link previews do not run JavaScript, so the Aambat page gets its own copy of the
 * built index.html with its title, description and share image already in place.
 * Netlify serves dist/brand/aambat.html at /brand/aambat.
 */
const aambatSharePage = () => ({
  name: 'aambat-share-page',
  apply: 'build' as const,
  writeBundle(options: { dir?: string }) {
    const outDir = options.dir ?? path.resolve(__dirname, 'dist')
    const { cover } = AAMBAT_IMAGES
    const tags = [
      `<title>${AAMBAT.pageTitle}</title>`,
      `<meta name="description" content="${AAMBAT.description}" />`,
      `<meta property="og:type" content="article" />`,
      `<meta property="og:url" content="${SITE_URL}${AAMBAT.route}" />`,
      `<meta property="og:title" content="${AAMBAT.pageTitle}" />`,
      `<meta property="og:description" content="${AAMBAT.description}" />`,
      `<meta property="og:image" content="${SITE_URL}${cover.src}" />`,
      `<meta property="og:image:width" content="${cover.width}" />`,
      `<meta property="og:image:height" content="${cover.height}" />`,
      `<meta property="og:image:alt" content="${cover.alt}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
    ].join('\n    ')
    const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')
    const page = html.replace(/<title>.*?<\/title>/s, tags)
    if (page === html) throw new Error('aambat-share-page: no <title> found in index.html')
    fs.mkdirSync(path.join(outDir, 'brand'), { recursive: true })
    fs.writeFileSync(path.join(outDir, 'brand/aambat.html'), page)
  },
})

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  assetsInclude: ['**/*.avif', '**/*.webp'],
  plugins: [inspectAttr(), react(), designSystemStatic(), aambatSharePage()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
