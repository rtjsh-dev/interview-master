// Runs after `vite build`. Writes the home page's content into its HTML, so it can be read before any script
// runs, and gives each public page its own title and link preview. Also writes robots.txt and sitemap.xml.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

const SITE_URL = (process.env.SITE_URL || 'https://interviewmaster.trajesh.com.np').replace(/\/$/, '')
const out = resolve(process.argv[2] || 'dist')
// Inside node_modules, so the built file finds React wherever the output goes
const server = resolve('node_modules/.prerender')

await build({ build: { ssr: 'src/entry-server.js', outDir: server, emptyOutDir: true, copyPublicDir: false }, logLevel: 'warn' })
const { renderHome, FAQ, site } = await import(pathToFileURL(resolve(server, 'entry-server.js')))
await rm(server, { recursive: true })

const { HOME, LOGIN, REGISTER, NOT_FOUND, APP, SITE_NAME } = site
const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const url = (path) => `${SITE_URL}${path}`

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': url('/#website'), name: SITE_NAME, url: url('/'), inLanguage: 'en' },
    {
      '@type': 'WebApplication',
      name: SITE_NAME,
      url: url('/'),
      description: HOME.description,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      author: { '@type': 'Person', name: 'Rajesh Thapa', url: 'https://github.com/rtjsh-dev' }
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } }))
    }
  ]
}

function publicHead({ path, title, description }) {
  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<link rel="canonical" href="${url(path)}" />`,
    '<meta name="robots" content="index, follow, max-image-preview:large" />',
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${url(path)}" />`,
    `<meta property="og:image" content="${url('/og.png')}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="Interview Master: a question card asking “Tell me about yourself.”" />',
    '<meta name="twitter:card" content="summary_large_image" />'
  ]
  return tags.join('\n    ')
}

const hiddenHead = ({ title }) => `<title>${escape(title)}</title>\n    <meta name="robots" content="noindex" />`

const template = await readFile(resolve(out, 'index.html'), 'utf8')
const TITLE = /<!-- The build replaces this title[^]*?<\/title>/
const ROOT = '<div id="root"></div>'
if (!TITLE.test(template) || !template.includes(ROOT)) throw new Error('index.html has lost its title or its root element.')

const page = (head, content = '') => template
  .replace(TITLE, () => head)
  .replace(ROOT, () => `<div id="root">${content}</div>`)

const homeHead = `${publicHead(HOME)}\n    <script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>`

const files = {
  'index.html': page(homeHead, renderHome()),
  'login.html': page(publicHead(LOGIN)),
  'register.html': page(publicHead(REGISTER)),
  // Everything behind the login. See the rewrites in vercel.json.
  'app.html': page(hiddenHead(APP)),
  // Vercel sends this with a real 404 status
  '404.html': page(hiddenHead(NOT_FOUND)),
  // Pages behind the login stay crawlable, because a blocked page can't be seen to say "noindex"
  'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${url('/sitemap.xml')}\n`,
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[HOME, REGISTER, LOGIN].map(({ path }) => `  <url><loc>${url(path)}</loc></url>`).join('\n')}\n</urlset>\n`
}
await Promise.all(Object.entries(files).map(([name, content]) => writeFile(resolve(out, name), content)))
console.log(`✓ wrote ${Object.keys(files).join(', ')} for ${SITE_URL}`)
