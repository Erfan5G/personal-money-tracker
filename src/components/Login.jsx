// Login screen. Uses email + password so it works the same on phone and computer.
import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('signIn') // 'signIn' or 'signUp'
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')

    const { error } =
      mode === 'signIn'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })

    if (error) setMessage(error.message)
    else if (mode === 'signUp') setMessage('Account created. Check your email to confirm, then sign in.')
    setBusy(false)
  }

  return (
    <main className="card narrow panel">
      <h1>Personal Money Tracker</h1>
      <p className="muted">Track income, expenses, budgets and savings.</p>

      <form onSubmit={handleSubmit} className="stack">
        <input type="email" placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        <input type="password" placeholder="Password (6+ characters)" value={password}
          onChange={(e) => setPassword(e.target.value)} required minLength={6}
          autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'} />
        <button type="submit" disabled={busy}>
          {mode === 'signIn' ? 'Sign in' : 'Create account'}
        </button>
      </form>

      {message && <p className="message">{message}</p>}

      <button className="link" onClick={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')}>
        {mode === 'signIn' ? 'No account yet? Create one' : 'Have an account? Sign in'}
      </button>
    </main>
  )
}
