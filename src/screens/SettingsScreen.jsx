// "Settings" tab: account details, sign out, and tap-to-pay setup.
import { supabase } from '../lib/supabase'
import TapSetup from '../components/TapSetup'

export default function SettingsScreen({ session, onTestPurchase }) {
  return (
    <>
      <section className="panel stack">
        <div>
          <p className="label">Signed in as</p>
          <p>{session.user.email}</p>
        </div>
        <button className="secondary wide" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </section>

      <TapSetup onTestPurchase={onTestPurchase} />
    </>
  )
}
