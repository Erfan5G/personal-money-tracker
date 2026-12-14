// React hook that tells you who is logged in.
// Returns undefined while loading, null when logged out, or the session object.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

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
