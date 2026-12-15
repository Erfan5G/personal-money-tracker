// Main screen: month picker, totals, quick-add form and the transaction list.
// This component owns the data; the child components only display it.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import * as api from '../lib/api'
import { monthLabel, monthRange } from '../lib/dates'
import QuickAdd from './QuickAdd'
import MonthSummary from './MonthSummary'
import TransactionList from './TransactionList'

export default function Home({ session }) {
  const [month, setMonth] = useState(() => new Date()) // any day in the shown month
  const [categories, setCategories] = useState([])
  const [transactions, setTransactions] = useState([])
  const [editing, setEditing] = useState(null) // transaction being edited
  const [error, setError] = useState('')

  // Categories only need loading once.
  useEffect(() => {
    api.getCategories().then(setCategories).catch((e) => setError(e.message))
  }, [])

  // Reload transactions whenever the month changes.
  const loadTransactions = useCallback(async () => {
    const { from, to } = monthRange(month)
    try {
      setTransactions(await api.getTransactions(from, to))
    } catch (e) {
      setError(e.message)
    }
  }, [month])

  useEffect(() => { loadTransactions() }, [loadTransactions])

  function changeMonth(step) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + step, 1))
    setEditing(null)
  }

  // Returns true on success so the form knows it can clear itself.
  async function handleSave(tx) {
    try {
      if (editing) {
        await api.updateTransaction(editing.id, tx)
        setEditing(null)
      } else {
        await api.addTransaction(tx)
      }
      setError('')
      await loadTransactions()
      return true
    } catch (e) {
      setError(e.message)
      return false
    }
  }

  async function handleDelete(tx) {
    if (!window.confirm('Delete this transaction?')) return
    try {
      await api.deleteTransaction(tx.id)
      await loadTransactions()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <main className="card">
      <header className="row">
        <h1>Money</h1>
        <button className="link" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </header>
      <p className="muted small">{session.user.email}</p>

      <div className="row month">
        <button className="link" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
        <strong>{monthLabel(month)}</strong>
        <button className="link" onClick={() => changeMonth(1)} aria-label="Next month">›</button>
      </div>

      <MonthSummary transactions={transactions} />

      {error && <p className="message">{error}</p>}

      {/* key forces a fresh form when switching between add and edit */}
      <QuickAdd
        key={editing?.id ?? 'new'}
        categories={categories}
        editing={editing}
        onSave={handleSave}
        onCancel={() => setEditing(null)}
      />

      <TransactionList
        transactions={transactions}
        categories={categories}
        onEdit={setEditing}
        onDelete={handleDelete}
      />
    </main>
  )
}
