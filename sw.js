// Makes the website an app that opens without internet. Pages come from the internet first, and from the last saved copy when it is slow or missing.
// Sign-in, registration, events and the admin screens always go to the server; app.js keeps its own last copy of the public list.
const V = 'v=18', PAGES = 'pv-' + V, PHOTOS = 'pv-photos', FONTS = 'pv-fonts', PHOTO_LIMIT = 60;
const FILES = ['./', ...['styles.css', 'app.js', 'ui.js', 'icons.js', 'content.js', 'assets/favicon.png'].map(f => `${f}?${V}`),
  'assets/pernem.webp', 'assets/pernem-phone.webp', 'assets/pedne-vikas-manch.webp', 'assets/sumitra-foundation.webp'];

self.addEventListener('install', e => e.waitUntil(caches.open(PAGES).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(all => Promise.all(all.filter(k => k.startsWith('pv-') && ![PAGES, PHOTOS, FONTS].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const save = async (name, key, r) => {
  if (!(r.ok || r.type === 'opaque') || r.redirected) return;
  try {
    const c = await caches.open(name); await c.put(key, r);
    if (name === PHOTOS) for (const old of (await c.keys()).slice(0, -PHOTO_LIMIT)) await c.delete(old);
  } catch {} // the phone is out of space
};

/* Fetches, and saves a copy in the background. */
const load = (e, name, key) => {
  let saved; const net = fetch(e.request).then(r => { saved = save(name, key, r.clone()); return r; });
  e.waitUntil(net.then(() => saved, () => {})); return net;
};
/* Internet first; the saved copy after four seconds or when there is no connection. */
async function page(e, key) {
  const net = load(e, PAGES, key), kept = await caches.match(key); if (!kept) return net;
  return Promise.race([net.then(r => r.status >= 500 ? kept : r, () => kept), new Promise(done => setTimeout(done, 4000, kept))]);
}
/* Saved copy first. With "renew", a newer one is fetched for next time. */
async function file(e, name, renew) {
  const kept = await caches.match(e.request), net = kept && !renew ? null : load(e, name, e.request);
  return kept || net;
}

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), home = new URL(self.registration.scope);
  if (r.method !== 'GET') return;
  if (u.hostname === 'fonts.gstatic.com') return e.respondWith(file(e, FONTS));
  if (u.hostname === 'fonts.googleapis.com') return e.respondWith(file(e, FONTS, true));
  if (u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return;
  const path = u.pathname.slice(home.pathname.length);
  if (r.mode === 'navigate') { if (path === '' || path === 'index.html') e.respondWith(page(e, home.href)); else if (path === 'privacy.html') e.respondWith(page(e, home.href + path)); }
  else if (path.startsWith('api/photo/')) e.respondWith(file(e, PHOTOS));
  else if (path.startsWith('api/')) return;
  else if (u.search === '?' + V) e.respondWith(file(e, PAGES));
  else if (path.startsWith('assets/')) e.respondWith(file(e, PHOTOS, true));
});
