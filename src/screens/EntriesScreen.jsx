// "Entries" tab: monthly totals, quick-add form and the transaction list.
import { useState } from 'react'
import * as api from '../lib/api'
import QuickAdd from '../components/QuickAdd'
import MonthSummary from '../components/MonthSummary'
import TransactionList from '../components/TransactionList'

export default function EntriesScreen({ categories, transactions, reload, onError }) {
  const [editing, setEditing] = useState(null) // transaction being edited

  // Returns true on success so the form knows it can clear itself.
  async function handleSave(tx) {
    try {
      if (editing) {
        await api.updateTransaction(editing.id, tx)
        setEditing(null)
      } else {
        await api.addTransaction(tx)
      }
      await reload()
      return true
    } catch (e) {
      onError(e.message)
      return false
    }
  }

  async function handleDelete(tx) {
    if (!window.confirm('Delete this transaction?')) return
    try {
      await api.deleteTransaction(tx.id)
      await reload()
    } catch (e) {
      onError(e.message)
    }
  }

  return (
    <>
      <MonthSummary transactions={transactions} />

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
    </>
  )
}
