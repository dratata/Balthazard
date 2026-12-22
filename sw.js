'use strict';

// Bump the version whenever a shell asset changes. Reports are never cached here.
const CACHE = 'balthazard-shell-v20';
const ASSETS = ['index.html', 'app.css', 'app-ui.js', 'calculator.js', 'workspace.js', 'report-pdf.js', 'pdfmake.min.js', 'vfs_fonts.js', 'manifest.webmanifest', 'icon.svg'];
const assetURLs = ASSETS.map(asset => new URL(asset, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(assetURLs)));
});
self.addEventListener('message', event => {
  if (event.data === 'ACTIVATE_UPDATE') self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('balthazard-shell-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isHome = url.pathname === new URL(self.registration.scope).pathname || url.href === new URL('index.html', self.registration.scope).href;
  if (!isHome && !assetURLs.includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(isHome ? new URL('index.html', self.registration.scope).href : request);
    return cached || fetch(request);
  })());
});
