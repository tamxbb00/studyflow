/* StudyFlow's service worker. It only keeps the app shell and static files, so the app opens quickly and still opens offline.
   It never stores students' notes, logins or AI answers: other websites and /api/ are left alone.
   (Notes a student saves for offline use are kept by the app itself, in IndexedDB.) */
const CACHE = 'studyflow-v1'

/* Saves the app right away, so it opens offline even after only one visit. */
async function keepShell() {
  const page = await fetch('/index.html', { cache: 'no-store' })
  if (!page.ok) return
  const html = await page.clone().text()
  const cache = await caches.open(CACHE)
  await cache.put('/index.html', page)
  const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  await Promise.all(files.map((f) => cache.add(f).catch(() => {})))
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(keepShell().catch(() => {}))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // Pages: the network first, and the last saved copy of the app when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            void caches.open(CACHE).then((c) => c.put('/index.html', copy))
          }
          return res
        })
        .catch(async () => (await caches.match('/index.html')) ?? Response.error()),
    )
    return
  }

  // Built files and icons: saved copy first.
  if (url.pathname.startsWith('/assets/') || /\.(png|svg|webmanifest|woff2?)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              void caches.open(CACHE).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
  }
})