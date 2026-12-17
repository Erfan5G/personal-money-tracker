// Login screen: sign in, create an account, or get a password reset email.
// Email + password works the same on phone and computer.
import { useState } from 'react'
import { supabase } from '../lib/supabase'

// Text that changes with the mode, kept together so the JSX stays readable.
const MODES = {
  signIn: { title: 'Welcome back', button: 'Sign in' },
  signUp: { title: 'Create your account', button: 'Create account' },
  reset: { title: 'Reset your password', button: 'Send reset link' },
}

export default function Login() {
  const [mode, setMode] = useState('signIn') // 'signIn', 'signUp' or 'reset'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState(null) // { type: 'error' | 'ok', text }
  const [busy, setBusy] = useState(false)

  function switchMode(newMode) {
    setMode(newMode)
    setNotice(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setNotice(null)

    let result
    if (mode === 'signIn') {
      result = await supabase.auth.signInWithPassword({ email, password })
    } else if (mode === 'signUp') {
      result = await supabase.auth.signUp({ email, password })
    } else {
      // The link in the email brings you back here to pick a new password.
      result = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname,
      })
    }

    if (result.error) {
      setNotice({ type: 'error', text: result.error.message })
    } else if (mode === 'signUp') {
      setNotice({ type: 'ok', text: 'Account created. Check your email to confirm it, then sign in.' })
    } else if (mode === 'reset') {
      setNotice({ type: 'ok', text: 'If that email has an account, a reset link is on its way.' })
    }
    setBusy(false)
  }

  return (
    <div className="auth">
      <header className="auth-hero">
        <img src="./favicon.svg" alt="" className="auth-logo" />
        <h1>Personal Money Tracker</h1>
        <p>Know where your money goes, every day.</p>
      </header>

      <main className="auth-card">
        {mode !== 'reset' && (
          <div className="toggle">
            <button type="button" className={mode === 'signIn' ? 'on' : ''}
              onClick={() => switchMode('signIn')}>Sign in</button>
            <button type="button" className={mode === 'signUp' ? 'on' : ''}
              onClick={() => switchMode('signUp')}>Create account</button>
          </div>
        )}

        <h2>{MODES[mode].title}</h2>

        <form onSubmit={handleSubmit} className="stack">
          <label>
            <span className="label">Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              required autoComplete="email" placeholder="you@example.com" />
          </label>

          {mode !== 'reset' && (
            <label>
              <span className="label">Password</span>
              <span className="password">
                <input type={showPassword ? 'text' : 'password'} value={password}
                  onChange={(e) => setPassword(e.target.value)} required minLength={6}
                  autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
                  placeholder="At least 6 characters" />
                <button type="button" className="link"
                  onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </span>
            </label>
          )}

          {notice && <p className={notice.type === 'error' ? 'message' : 'message ok'}>{notice.text}</p>}

          <button type="submit" className="wide" disabled={busy}>
            {busy ? 'Please wait…' : MODES[mode].button}
          </button>
        </form>

        {mode === 'signIn' && (
          <button className="link" onClick={() => switchMode('reset')}>Forgot password?</button>
        )}
        {mode === 'reset' && (
          <button className="link" onClick={() => switchMode('signIn')}>Back to sign in</button>
        )}
      </main>
    </div>
  )
}
