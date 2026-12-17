// Top-level component: decides which screen to show.
import { isConfigured } from './lib/supabase'
import { useSession, usePasswordRecovery } from './lib/useSession'
import Login from './components/Login'
import Home from './components/Home'
import NewPassword from './components/NewPassword'

export default function App() {
  if (!isConfigured) return <SetupNeeded />
  return <AuthGate />
}

function AuthGate() {
  const session = useSession()
  const [recovering, doneRecovering] = usePasswordRecovery()
  if (session === undefined) return <p className="center muted">Loading…</p>
  if (recovering) return <NewPassword onDone={doneRecovering} />
  return session ? <Home session={session} /> : <Login />
}

// Shown when the Supabase keys are missing, so the app explains itself
// instead of crashing.
function SetupNeeded() {
  return (
    <main className="card narrow panel">
      <h1>Setup needed</h1>
      <p>Copy <code>.env.example</code> to <code>.env</code> and add your Supabase URL and anon key.</p>
    </main>
  )
}
