// "Settings" tab: account details and sign out.
import { supabase } from '../lib/supabase'

export default function SettingsScreen({ session }) {
  return (
    <section className="panel stack">
      <div>
        <p className="label">Signed in as</p>
        <p>{session.user.email}</p>
      </div>
      <button className="secondary wide" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </section>
  )
}
