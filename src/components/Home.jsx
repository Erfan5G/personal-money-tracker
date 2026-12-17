// Main app shell after login: header, month picker, the current tab, the
// bottom tab bar and the "+" button. It loads the data that several tabs
// share (categories and the selected month's transactions) and owns the
// add/edit sheet, so it can be opened from any tab.
import { useCallback, useEffect, useState } from 'react'
import * as api from '../lib/api'
import { monthLabel, monthRange } from '../lib/dates'
import Icon from './Icon'
import Sheet from './Sheet'
import QuickAdd from './QuickAdd'
import EntriesScreen from '../screens/EntriesScreen'
import BudgetsScreen from '../screens/BudgetsScreen'
import SavingsScreen from '../screens/SavingsScreen'
import SettingsScreen from '../screens/SettingsScreen'

const TABS = [
  { id: 'entries', label: 'Entries', icon: 'list' },
  { id: 'budgets', label: 'Budgets', icon: 'chart' },
  { id: 'savings', label: 'Savings', icon: 'piggy' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
]

export default function Home({ session }) {
  const [tab, setTab] = useState('entries')
  const [month, setMonth] = useState(() => new Date()) // any day in the shown month
  const [categories, setCategories] = useState([])
  const [transactions, setTransactions] = useState([])
  const [error, setError] = useState('')
  // The add/edit sheet: null when closed, {} to add, or a transaction to edit.
  const [sheet, setSheet] = useState(null)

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

  // Save from the sheet. Returns true on success so the form can reset.
  async function handleSave(tx) {
    try {
      if (sheet?.id) await api.updateTransaction(sheet.id, tx)
      else await api.addTransaction(tx)
      setSheet(null)
      await reload()
      return true
    } catch (e) {
      setError(e.message)
      return false
    }
  }

  // Props every screen gets.
  const shared = { categories, transactions, reload, onError: setError, onEdit: setSheet }
  const showMonth = tab !== 'settings'

  return (
    <div className="app">
      <header className="topbar">
        <h1>{TABS.find((t) => t.id === tab).label}</h1>
        {showMonth && (
          <div className="month-picker">
            <button className="link" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
            <span>{monthLabel(month)}</span>
            <button className="link" onClick={() => changeMonth(1)} aria-label="Next month">›</button>
          </div>
        )}
      </header>

      <main className="content">
        {error && <p className="message">{error}</p>}
        {tab === 'entries' && <EntriesScreen {...shared} />}
        {tab === 'budgets' && <BudgetsScreen {...shared} />}
        {tab === 'savings' && <SavingsScreen {...shared} />}
        {tab === 'settings' && <SettingsScreen session={session} />}
      </main>

      {tab !== 'settings' && (
        <button className="fab" onClick={() => setSheet({})} aria-label="Add transaction">
          <Icon name="plus" size={28} />
        </button>
      )}

      {sheet && (
        <Sheet title={sheet.id ? 'Edit transaction' : 'New transaction'} onClose={() => setSheet(null)}>
          <QuickAdd categories={categories} editing={sheet.id ? sheet : null}
            onSave={handleSave} onCancel={() => setSheet(null)} />
        </Sheet>
      )}

      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />{t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
