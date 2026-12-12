import { defineConfig, loadEnv } from 'vite'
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

function sharePreview(siteUrl) {
  let homepage;
  if (siteUrl) {
    const url = URL.parse(siteUrl);
    if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
      throw new Error('Set VITE_SITE_URL to the public portfolio URL, including https://.');
    }
    homepage = url.origin + '/';
  }

  const image = homepage ? new URL('portfolio-preview.jpg', homepage).href : '/portfolio-preview.jpg';
  return {
    name: 'portfolio-share-preview',
    transformIndexHtml: {
      order: 'pre',
      handler() {
        const tags = [
          { tag: 'meta', attrs: { property: 'og:image', content: image }, injectTo: 'head-prepend' },
          { tag: 'meta', attrs: { name: 'twitter:image', content: image } }
        ];
        if (homepage) {
          tags.push(
            { tag: 'link', attrs: { rel: 'canonical', href: homepage } },
            { tag: 'meta', attrs: { property: 'og:url', content: homepage } }
          );
        }
        return tags;
      }
    }
  };
}

export default defineConfig(({ mode }) => {
  const { VITE_SITE_URL } = loadEnv(mode, process.cwd(), 'VITE_SITE_URL');
  const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const siteUrl = VITE_SITE_URL?.trim() || (productionDomain ? 'https://' + productionDomain : undefined);
  return { plugins: [react(), skillIcons(), tailwindcss(), sharePreview(siteUrl)] };
});
