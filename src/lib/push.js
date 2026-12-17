// Turning push notifications on and off for this device.
//
// On iPhone this only works in the Home Screen app (iOS 16.4 or newer),
// not in a Safari tab, so isPushSupported() returns false there.
import { supabase } from './supabase'

const TAP_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tap`

export function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

// True when the app was opened from the Home Screen (not a browser tab).
export function isHomeScreenApp() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
}

// The push subscription this device already has, or null.
export async function getDeviceSubscription() {
  if (!isPushSupported()) return null
  const registration = await navigator.serviceWorker.ready
  return registration.pushManager.getSubscription()
}

// Ask for permission, subscribe this device, and save it to the database.
// Must be called from a tap (iPhone only shows the prompt after a tap).
export async function enablePush() {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Notifications are blocked. Allow them in iPhone Settings > Notifications > Money.')

  // The public VAPID key comes from the tap function, so the app doesn't
  // need it at build time.
  const response = await fetch(TAP_FUNCTION_URL)
  if (!response.ok) throw new Error('The tap function is not deployed yet (see README).')
  const { publicKey } = await response.json()

  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true, // every push must show a notification
    applicationServerKey: publicKey,
  })

  const { endpoint, keys } = subscription.toJSON()
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: 'endpoint' })
  if (error) throw new Error(error.message)
}

export async function disablePush() {
  const subscription = await getDeviceSubscription()
  if (!subscription) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
  await subscription.unsubscribe()
}
