// Main app shell after login: header, month picker, the current tab, the
// bottom tab bar and the "+" button. It loads the data that several tabs
// share (categories and the selected month's transactions) and owns the
// add/edit sheet, so it can be opened from any tab.
//
// It also keeps the list of Apple Pay purchases logged by the iPhone
// Shortcut ("tap purchases"), and opens the sheet for one when the app is
// opened with ?review in the URL, right after you pay. A notification links
// to ?review=<id> to open that exact purchase.
import { useCallback, useEffect, useState } from 'react'
import * as api from '../lib/api'
import { monthLabel, monthRange, toISODate } from '../lib/dates'
import Icon from './Icon'
import Sheet from './Sheet'
import QuickAdd from './QuickAdd'
import TapInbox from './TapInbox'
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
  const [tapPayments, setTapPayments] = useState([])
  // The add/edit sheet: null when closed, otherwise
  // { title, initial, id (when editing), pendingId (when from a tap purchase) }.
  const [sheet, setSheet] = useState(sheetFromLink)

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

  // Tap purchases. If the database update hasn't been run yet this fails,
  // and we just show nothing instead of an error.
  const reloadTaps = useCallback(async () => {
    try {
      const payments = await api.getPendingPayments()
      setTapPayments(payments)
      return payments
    } catch {
      return []
    }
  }, [])

  // Check again whenever you come back to the app (e.g. after paying).
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && reloadTaps()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [reloadTaps])

  // Load tap purchases on start. With ?review in the link (from the
  // Shortcut or a notification), open that purchase, or the newest one.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const review = params.has('review')
    const reviewId = params.get('review')
    window.history.replaceState(null, '', window.location.pathname) // so a refresh doesn't reopen it
    reloadTaps().then((payments) => {
      const payment = payments.find((p) => p.id === reviewId) ?? payments[0]
      if (review && payment) openTapPayment(payment)
    })
  }, [reloadTaps])

  function changeMonth(step) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + step, 1))
  }

  function openAdd() {
    setSheet({ title: 'New transaction', initial: {} })
  }

  function openEdit(tx) {
    setSheet({ title: 'Edit transaction', initial: tx, id: tx.id })
  }

  // Fill the form from a tap purchase, guessing the category from the last
  // time you paid at the same place.
  async function openTapPayment(payment) {
    const categoryId = await api.guessCategory(payment.merchant).catch(() => null)
    setSheet({
      title: 'Add tap purchase',
      initial: {
        kind: 'expense',
        amount: payment.amount,
        note: payment.merchant,
        category_id: categoryId,
        occurred_on: toISODate(new Date(payment.paid_at)),
      },
      pendingId: payment.id,
      source: 'apple_pay',
    })
  }

  async function dismissTapPayment(payment) {
    try {
      await api.resolvePendingPayment(payment.id, 'dismissed')
      await reloadTaps()
    } catch (e) {
      setError(e.message)
    }
  }

  // Save from the sheet. Returns true on success so the form can reset.
  async function handleSave(tx) {
    try {
      if (sheet.id) {
        await api.updateTransaction(sheet.id, tx)
      } else {
        const saved = await api.addTransaction({ ...tx, source: sheet.source ?? 'manual' })
        if (sheet.pendingId) {
          await api.resolvePendingPayment(sheet.pendingId, 'added', saved.id)
          await reloadTaps()
        }
      }
      setSheet(null)
      await reload()
      return true
    } catch (e) {
      setError(e.message)
      return false
    }
  }

  // Props every screen gets.
  const shared = { categories, transactions, reload, onError: setError, onEdit: openEdit }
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
        {tab === 'entries' && (
          <EntriesScreen {...shared}>
            <TapInbox payments={tapPayments} onPick={openTapPayment} onDismiss={dismissTapPayment} />
          </EntriesScreen>
        )}
        {tab === 'budgets' && <BudgetsScreen {...shared} />}
        {tab === 'savings' && <SavingsScreen {...shared} />}
        {tab === 'settings' && <SettingsScreen session={session} onTestPurchase={reloadTaps} />}
      </main>

      {tab !== 'settings' && (
        <button className="fab" onClick={openAdd} aria-label="Add transaction">
          <Icon name="plus" size={28} />
        </button>
      )}

      {sheet && (
        <Sheet title={sheet.title} onClose={() => setSheet(null)}>
          {sheet.source === 'apple_pay' && (
            <p className="tap-banner">Paid with Apple Pay. Pick a category and tap Add.</p>
          )}
          <QuickAdd key={sheet.pendingId ?? sheet.id ?? 'new'} categories={categories}
            initial={sheet.initial} isEdit={Boolean(sheet.id)}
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

// A link like ?amount=6.45&merchant=Cafe opens the add sheet with those
// filled in. Used by the simple version of the Shortcut.
function sheetFromLink() {
  const params = new URLSearchParams(window.location.search)
  if (!params.has('amount')) return null
  return {
    title: 'Add tap purchase',
    initial: {
      amount: parseFloat(params.get('amount').replace(/[^0-9.]/g, '')) || '',
      note: params.get('merchant') ?? '',
    },
    source: 'apple_pay',
  }
}
