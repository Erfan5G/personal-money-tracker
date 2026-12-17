// "tap" Edge Function: the iPhone Shortcut calls this every time you pay
// with Apple Pay.
//
//   POST { capture_key, amount, merchant, card }
//     1. saves the purchase with log_tap_payment (it shows up in the app)
//     2. sends a push notification to every device you turned them on for:
//        "Add CA$6.45 at Starbucks?" Tapping it opens the add form.
//
//   GET
//     returns the public VAPID key, which the app needs to subscribe
//     a device to notifications.
//
// Secrets (Supabase > Edge Functions > Secrets):
//   VAPID_KEYS     JSON printed by generate-vapid-keys.ts (next to this file)
//   VAPID_CONTACT  e.g. mailto:you@example.com (push services ask for one)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
//
// This function checks the capture key itself, so turn off "Enforce JWT"
// for it (see supabase/config.toml).
import { createClient } from 'jsr:@supabase/supabase-js@2'
import * as webpush from 'jsr:@negrel/webpush@0.5'

// The service role key skips Row Level Security, so this function can read
// the subscriptions of whichever user the capture key belongs to.
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

const vapidKeys = await webpush.importVapidKeys(JSON.parse(Deno.env.get('VAPID_KEYS')!), {
  extractable: false,
})
const appServer = await webpush.ApplicationServer.new({
  contactInformation: Deno.env.get('VAPID_CONTACT') ?? 'mailto:admin@example.com',
  vapidKeys,
})

// The app is on another domain (GitHub Pages), so allow browser calls.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })

  if (req.method === 'GET') {
    const publicKey = await webpush.exportApplicationServerKey(vapidKeys)
    return json({ publicKey })
  }

  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405)

  let body
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Body must be JSON' }, 400)
  }

  // 1. Save the purchase. log_tap_payment checks the key and cleans the amount.
  const { data: paymentId, error } = await supabase.rpc('log_tap_payment', {
    capture_key: body.capture_key ?? '',
    amount: String(body.amount ?? ''),
    merchant: body.merchant ?? null,
    card: body.card ?? null,
  })
  if (error) return json({ error: error.message }, 400)

  const { data: payment } = await supabase
    .from('pending_payments')
    .select('user_id, amount, merchant')
    .eq('id', paymentId)
    .single()

  // 2. Notify every device this user turned notifications on for.
  const { data: devices } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', payment!.user_id)

  const message = JSON.stringify({
    title: `Add $${Number(payment!.amount).toFixed(2)}${payment!.merchant ? ` at ${payment!.merchant}` : ''}?`,
    body: 'Tap to pick a category.',
    url: `./?review=${paymentId}`,
  })

  let sent = 0
  for (const device of devices ?? []) {
    try {
      await appServer
        .subscribe({ endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } })
        .pushTextMessage(message, { urgency: webpush.Urgency.High, ttl: 60 * 60 })
      sent++
    } catch (e) {
      // The phone unsubscribed or reinstalled the app: forget this device.
      if (e instanceof webpush.PushMessageError && e.isGone()) {
        await supabase.from('push_subscriptions').delete().eq('id', device.id)
      } else {
        console.error('Push failed', e)
      }
    }
  }

  return json({ id: paymentId, notified: sent })
})

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}
