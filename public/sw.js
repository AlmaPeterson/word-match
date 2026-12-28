// Saves the whole game on the iPad. The file list in precache.js is made by `npm run build`.
importScripts('precache.js');
const PREFIX = 'word-match-';
const CACHE = PREFIX + self.PRECACHE.version;

self.addEventListener('install', (event) => {
  // All or nothing: if one file fails, the old version stays in use.
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(self.PRECACHE.files.map((f) => new Request(f, { cache: 'reload' })))));
});

// Sent when someone taps the update button.
self.addEventListener('message', (event) => {
  if (event.data === 'use-new-version') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(
      keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(event.request, { ignoreSearch: true }))
    .then((hit) => hit || fetch(event.request)));
});
