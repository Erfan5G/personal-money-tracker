// Service worker. It makes the app installable, and shows push
// notifications ("Add $6.45 at Starbucks?") sent by the "tap" Edge Function.
// It always goes to the network for pages, so you never see stale data.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})

// A push arrived: show it. The message is JSON { title, body, url }.
self.addEventListener('push', (event) => {
  const message = event.data ? event.data.json() : { title: 'Money', body: '' }
  event.waitUntil(
    self.registration.showNotification(message.title, {
      body: message.body,
      icon: 'icon-192.png',
      data: { url: message.url ?? './' },
    }),
  )
})

// The notification was tapped: open the app on that purchase. If the app is
// already open, reuse that window instead of opening another one.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data.url, self.registration.scope).href

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows[0]
      if (open) return open.navigate(url).then((w) => (w ?? open).focus())
      return self.clients.openWindow(url)
    }),
  )
})
