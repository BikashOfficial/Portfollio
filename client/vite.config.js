import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

import react from '@vitejs/plugin-react'
import * as icons from 'simple-icons'

// Only send the name index and the logos actually requested by the page.
function skillIcons() {
  const catalog = Object.values(icons)
  const logos = new Map(catalog.map(({ slug, hex, path }) => {
    const [r, g, b] = hex.match(/../g).map(channel => parseInt(channel, 16))
    const color = 0.299 * r + 0.587 * g + 0.114 * b < 85 ? 'e6ebef' : hex
    return [`/skill-icons/${slug}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${color}" d="${path}"/></svg>`]
  }))
  return {
    name: 'skill-icons',
    resolveId(id) {
      if (id === 'virtual:skill-icons') return '\0' + id
    },
    load(id) {
      if (id === '\0virtual:skill-icons') {
        return 'export default ' + JSON.stringify(catalog.map(({ title, slug }) => [title, slug]))
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const svg = logos.get(req.url)
        if (!svg) return next()
        res.setHeader('Content-Type', 'image/svg+xml')
        res.end(svg)
      })
    },
    generateBundle() {
      for (const [url, source] of logos) {
        this.emitFile({ type: 'asset', fileName: url.slice(1), source })
      }
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), skillIcons(),
    tailwindcss(),
  ],
})
