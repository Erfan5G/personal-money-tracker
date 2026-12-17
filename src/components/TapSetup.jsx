// Settings for tap-to-pay: turn on notifications for this device, and the
// step-by-step guide for the iPhone Shortcut.
//
// How it works: iOS Shortcuts has a "Transaction" automation that runs when
// you tap a card in Wallet. It sends the amount and merchant to our "tap"
// Edge Function, which saves the purchase and sends a push notification:
// "Add $6.45 at Starbucks?". Tapping it opens the add form, filled in.
import { useEffect, useState } from 'react'
import * as api from '../lib/api'
import * as push from '../lib/push'
import { SHORTCUT_URL } from '../lib/config'

const TAP_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tap`
const APP_URL = window.location.origin + window.location.pathname

export default function TapSetup({ onTestPurchase }) {
  const [key, setKey] = useState(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    api.getCaptureKey().then(setKey).catch(() => setStatus('Run the files in supabase/migrations in Supabase first.'))
  }, [])

  async function newKey() {
    if (!window.confirm('Make a new key? The Shortcut will stop working until you paste the new one.')) return
    setKey(await api.resetCaptureKey())
  }

  // Sends a purchase exactly like the Shortcut does, notification included.
  async function sendTest() {
    setStatus('Sending…')
    try {
      const response = await fetch(TAP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ capture_key: key, amount: 'CA$4.50', merchant: 'Test purchase', card: 'Test card' }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setStatus(`Test purchase saved. Notification sent to ${result.notified} device(s).`)
      onTestPurchase()
    } catch (e) {
      setStatus(`Test failed: ${e.message}`)
    }
  }

  return (
    <>
      <Notifications />

      <section className="panel stack">
        <div>
          <h2 className="section-title">Add expenses when you tap to pay</h2>
          <p className="muted small">
            Set this up once on your iPhone. Every time you pay with Apple Pay, the
            purchase is saved here and you get a notification to pick a category.
          </p>
        </div>

        {status && <p className="tap-banner">{status}</p>}

        {key && (
          <>
            {SHORTCUT_URL ? <QuickSteps captureKey={key} /> : (
              <ol className="steps">
                <li>Open the <b>Shortcuts</b> app, go to <b>Automation</b>, tap <b>+</b> and pick <b>Transaction</b>.</li>
                <li>Choose your cards, keep <b>Is Tapped</b> on, select <b>Run Immediately</b>, then <b>New Blank Automation</b>.</li>
                <li>
                  Add <b>Get Contents of URL</b> with this URL:
                  <Copy value={TAP_URL} />
                  Tap <b>Show More</b>, set Method to <b>POST</b> and Request Body to <b>JSON</b>, then
                  add four Text fields: <b>capture_key</b> = your key below,
                  <b> amount</b> = Shortcut Input › Amount, <b>merchant</b> = Shortcut Input › Merchant,
                  <b> card</b> = Shortcut Input › Card or Pass.
                  <Copy value={key} />
                </li>
                <li>
                  That's it. No notifications? Add <b>Open URLs</b> with this link instead,
                  and the app pops open in Safari after you pay:
                  <Copy value={`${APP_URL}?review`} />
                </li>
              </ol>
            )}

            <div className="row gap">
              <button className="secondary" onClick={sendTest}>Send a test purchase</button>
              <button className="secondary" onClick={newKey}>New key</button>
            </div>
            <p className="muted small">Keep your key private. Anyone with it can add purchases to your list.</p>
          </>
        )}
      </section>
    </>
  )
}

// The easy setup: install the shared shortcut, then point an automation at it.
function QuickSteps({ captureKey }) {
  // Copy the key first, because the shortcut asks for it while installing.
  async function install() {
    await navigator.clipboard.writeText(captureKey).catch(() => {})
    window.location.href = SHORTCUT_URL
  }

  return (
    <ol className="steps">
      <li>
        <button className="wide" onClick={install}>Install tap-to-pay</button>
        Your key is copied. Tap <b>Add Shortcut</b> and paste it when asked.
      </li>
      <li>
        In the <b>Shortcuts</b> app, go to <b>Automation</b>, tap <b>+</b>, pick <b>Transaction</b>,
        choose your cards and <b>Run Immediately</b>.
      </li>
      <li>Tap <b>Next</b> and pick <b>Money Tap</b> from the list. Done.</li>
    </ol>
  )
}

// On/off switch for push notifications on this device.
function Notifications() {
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    push.getDeviceSubscription().then((sub) => setEnabled(Boolean(sub))).catch(() => {})
  }, [])

  async function toggle() {
    setBusy(true)
    setError('')
    try {
      if (enabled) await push.disablePush()
      else await push.enablePush()
      setEnabled(!enabled)
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  let hint = 'Get “Add $6.45 at Starbucks?” right after you pay.'
  if (!push.isHomeScreenApp()) hint = 'On iPhone, open the app from your Home Screen to turn these on.'
  else if (!push.isPushSupported()) hint = 'This device doesn’t support notifications from web apps (iPhone needs iOS 16.4+).'

  return (
    <section className="panel stack">
      <div className="row">
        <div>
          <h2 className="section-title">Notifications</h2>
          <p className="muted small">{hint}</p>
        </div>
        <button className={enabled ? 'secondary' : ''} onClick={toggle}
          disabled={busy || !push.isPushSupported()}>
          {enabled ? 'Turn off' : 'Turn on'}
        </button>
      </div>
      {error && <p className="message">{error}</p>}
    </section>
  )
}

// A value with a Copy button, for pasting into the Shortcuts app.
function Copy({ value }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <span className="copy-field">
      <code>{value}</code>
      <button type="button" className="secondary" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
    </span>
  )
}
