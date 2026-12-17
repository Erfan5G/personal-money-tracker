// Run once to make the VAPID keys that sign push notifications:
//   deno run supabase/functions/tap/generate-vapid-keys.ts
// Paste the printed JSON into the VAPID_KEYS secret. Keep it private.
import * as webpush from 'jsr:@negrel/webpush@0.5'

const keys = await webpush.generateVapidKeys({ extractable: true })
console.log(JSON.stringify(await webpush.exportVapidKeys(keys)))
