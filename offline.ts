import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

/** Writes sw.js with the list of all built files, so the app opens without internet after the first visit. */
export function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const hash = createHash('sha256')
        for (const file of Object.values(bundle)) hash.update(file.fileName).update(file.type === 'chunk' ? file.code : file.source)
        const fixed = readdirSync('public').filter((f) => !f.startsWith('.'))
        for (const f of fixed) hash.update(readFileSync(`public/${f}`))
        const files = [...new Set(['index.html', ...Object.keys(bundle), ...fixed])]
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker(hash.digest('hex').slice(0, 12), files) })
      },
    },
  }
}

// A new version takes over once all windows of the old one are closed. Until then each version has its own complete cache.
const worker = (version: string, files: string[]) => `const PREFIX = 'abi-planer-'
const CACHE = PREFIX + '${version}'
const FILES = ${JSON.stringify(files)}
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
// Servers add "Vary: Origin", which would hide a stored script from the page.
const own = (request) => caches.open(CACHE).then((c) => c.match(request, { ignoreVary: true }))
// Pages: the newest from the network, the stored one if that fails or takes too long.
const page = async (request) => {
  const stored = await own('index.html')
  const fresh = fetch(request).then((r) => (r.ok || !stored ? r : stored))
  if (!stored) return fresh
  return Promise.race([fresh.catch(() => stored), new Promise((done) => setTimeout(() => done(stored), 3000))])
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(e.request.mode === 'navigate' ? page(e.request) : own(e.request).then((r) => r ?? fetch(e.request)))
})
`
