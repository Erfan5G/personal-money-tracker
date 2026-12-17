// Shown after opening a password reset link: pick a new password.
import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function NewPassword({ onDone }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setError(error.message)
    else onDone()
  }

  return (
    <div className="auth">
      <main className="auth-card">
        <h2>Pick a new password</h2>
        <form onSubmit={handleSubmit} className="stack">
          <label>
            <span className="label">New password</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              required minLength={6} autoComplete="new-password" placeholder="At least 6 characters" />
          </label>
          {error && <p className="message">{error}</p>}
          <button type="submit" className="wide" disabled={busy}>Save password</button>
        </form>
      </main>
    </div>
  )
}
