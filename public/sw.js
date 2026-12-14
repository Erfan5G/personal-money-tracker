// Minimal service worker. Its only job for now is to make the app
// "installable". It always goes to the network, so you never see stale data.
// Offline support can be added later.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
