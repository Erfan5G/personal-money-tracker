// Main app shell after login: header, month picker, the current tab, and the
// bottom tab bar. It loads the data that several tabs share (categories and
// the selected month's transactions) and passes it down.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import * as api from '../lib/api'
import { monthLabel, monthRange } from '../lib/dates'
import EntriesScreen from '../screens/EntriesScreen'
import BudgetsScreen from '../screens/BudgetsScreen'
import SavingsScreen from '../screens/SavingsScreen'

const TABS = [
  { id: 'entries', label: 'Entries', icon: '🧾' },
  { id: 'budgets', label: 'Budgets', icon: '📊' },
  { id: 'savings', label: 'Savings', icon: '🐷' },
]

export default function Home({ session }) {
  const [tab, setTab] = useState('entries')
  const [month, setMonth] = useState(() => new Date()) // any day in the shown month
  const [categories, setCategories] = useState([])
  const [transactions, setTransactions] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.getCategories().then(setCategories).catch((e) => setError(e.message))
  }, [])

  const reload = useCallback(async () => {
    const { from, to } = monthRange(month)
    try {
      setTransactions(await api.getTransactions(from, to))
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [month])

  useEffect(() => { reload() }, [reload])

  function changeMonth(step) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + step, 1))
  }

  // Props every screen gets.
  const shared = { categories, transactions, reload, onError: setError }

  return (
    <div className="app">
      <header className="topbar">
        <div className="row">
          <h1>Money</h1>
          <button className="link" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
        <div className="row month">
          <button className="link" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
          <strong>{monthLabel(month)}</strong>
          <button className="link" onClick={() => changeMonth(1)} aria-label="Next month">›</button>
        </div>
      </header>

      <main className="content">
        {error && <p className="message">{error}</p>}
        {tab === 'entries' && <EntriesScreen {...shared} />}
        {tab === 'budgets' && <BudgetsScreen {...shared} />}
        {tab === 'savings' && <SavingsScreen {...shared} />}
        <p className="muted small center-text">{session.user.email}</p>
      </main>

      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span>{t.icon}</span>{t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
