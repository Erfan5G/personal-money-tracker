// React hooks that tell you who is logged in.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Returns undefined while loading, null when logged out, or the session object.
export function useSession() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    // 1. Read the session saved in the browser (if any).
    supabase.auth.getSession().then(({ data }) => setSession(data.session))

    // 2. Keep it up to date when the user logs in or out.
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return session
}

// True after the user opens a "reset password" email link, until they pick a
// new password. Supabase signs them in and fires PASSWORD_RECOVERY.
export function usePasswordRecovery() {
  const [recovering, setRecovering] = useState(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return [recovering, () => setRecovering(false)]
}
