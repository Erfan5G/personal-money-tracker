// "Entries" tab: monthly totals and the transaction list.
// Adding and editing happen in the sheet that Home opens.
import * as api from '../lib/api'
import MonthSummary from '../components/MonthSummary'
import TransactionList from '../components/TransactionList'

// `children` is the tap purchases inbox, shown between the totals and the list.
export default function EntriesScreen({ categories, transactions, reload, onError, onEdit, children }) {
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
      {children}
      <TransactionList
        transactions={transactions}
        categories={categories}
        onEdit={onEdit}
        onDelete={handleDelete}
      />
    </>
  )
}
