// Home screen after login. For step 1 it only proves the database works:
// it shows your categories (created automatically when you sign up).
// Quick entry, budgets and the saving plan come in steps 2 and 3.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Home({ session }) {
  const [categories, setCategories] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('categories')
      .select('id, name, kind, icon')
      .order('kind')
      .order('name')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setCategories(data)
      })
  }, [])

  return (
    <main className="card">
      <header className="row">
        <h1>Money</h1>
        <button className="link" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </header>
      <p className="muted">Signed in as {session.user.email}</p>

      <h2>Your categories</h2>
      {error && <p className="message">{error}</p>}
      <ul className="chips">
        {categories.map((c) => (
          <li key={c.id} className={c.kind}>{c.icon} {c.name}</li>
        ))}
      </ul>
    </main>
  )
}
