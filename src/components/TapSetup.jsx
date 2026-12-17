// Step-by-step guide for the iPhone Shortcut that logs every Apple Pay tap.
//
// How it works: iOS Shortcuts has a "Transaction" automation that runs when
// you tap a card in Wallet. It sends the amount and merchant to our
// log_tap_payment database function, shows a notification, and can open the
// app so you can pick a category right there.
import { useEffect, useState } from 'react'
import * as api from '../lib/api'
import { supabase } from '../lib/supabase'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const APP_URL = window.location.origin + window.location.pathname

export default function TapSetup({ onTestPurchase }) {
  const [key, setKey] = useState(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    api.getCaptureKey().then(setKey).catch(() => setStatus('Run supabase/migrations/002_tap_payments.sql in Supabase first.'))
  }, [])

  async function newKey() {
    if (!window.confirm('Make a new key? The Shortcut will stop working until you paste the new one.')) return
    setKey(await api.resetCaptureKey())
  }

  // Calls the same function the Shortcut does, to check everything works.
  async function sendTest() {
    const { error } = await supabase.rpc('log_tap_payment', {
      capture_key: key, amount: 'CA$4.50', merchant: 'Test purchase', card: 'Test card',
    })
    setStatus(error ? error.message : 'Test purchase sent. Check the Entries tab.')
    if (!error) onTestPurchase()
  }

  return (
    <section className="panel stack">
      <div>
        <h2 className="section-title">Add expenses when you tap to pay</h2>
        <p className="muted small">
          Set this up once on your iPhone. Every time you pay with Apple Pay, the
          purchase is saved here and the app pops up so you can pick a category.
        </p>
      </div>

      {status && <p className="tap-banner">{status}</p>}

      {key && (
        <>
          <ol className="steps">
            <li>Open the <b>Shortcuts</b> app, go to <b>Automation</b>, tap <b>+</b> and pick <b>Transaction</b>.</li>
            <li>Choose your cards, keep <b>Is Tapped</b> on, select <b>Run Immediately</b>, then <b>New Blank Automation</b>.</li>
            <li>
              Add <b>Get Contents of URL</b> with this URL:
              <Copy value={`${SUPABASE_URL}/rest/v1/rpc/log_tap_payment`} />
              Tap <b>Show More</b>: Method <b>POST</b>, add a header <b>apikey</b> with:
              <Copy value={ANON_KEY} />
              Request Body <b>JSON</b> with four Text fields:
              <b> capture_key</b> = your key below, <b>amount</b> = Shortcut Input › Amount,
              <b> merchant</b> = Shortcut Input › Merchant, <b>card</b> = Shortcut Input › Card or Pass.
              <Copy value={key} />
            </li>
            <li>Add <b>Show Notification</b>, e.g. “Logged Amount at Merchant”.</li>
            <li>
              For the pop-up, add <b>Open URLs</b> with:
              <Copy value={`${APP_URL}?review`} />
              It opens in Safari, so sign in there once too.
            </li>
          </ol>

          <div className="row gap">
            <button className="secondary" onClick={sendTest}>Send a test purchase</button>
            <button className="secondary" onClick={newKey}>New key</button>
          </div>
          <p className="muted small">Keep your key private. Anyone with it can add purchases to your list.</p>
        </>
      )}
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
