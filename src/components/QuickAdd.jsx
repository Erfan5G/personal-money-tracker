// Form to add a new transaction, or edit an existing one.
// Designed for speed on a phone: type the amount, tap a category, tap Save.
import { useState } from 'react'
import { today } from '../lib/dates'

// `initial` fills in the form: an existing transaction when editing, or a
// purchase from tap-to-pay. `isEdit` changes the button text.
export default function QuickAdd({ categories, initial = {}, isEdit = false, onSave, onCancel }) {
  const [kind, setKind] = useState(initial.kind ?? 'expense')
  const [amount, setAmount] = useState(initial.amount ? String(initial.amount) : '')
  const [categoryId, setCategoryId] = useState(initial.category_id ?? null)
  const [date, setDate] = useState(initial.occurred_on ?? today())
  const [note, setNote] = useState(initial.note ?? '')
  const [busy, setBusy] = useState(false)

  // Only show categories that match "Expense" or "Income".
  const visibleCategories = categories.filter((c) => c.kind === kind)

  function switchKind(newKind) {
    setKind(newKind)
    setCategoryId(null) // the old category belongs to the other kind
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    const saved = await onSave({
      kind,
      amount: Number(amount),
      category_id: categoryId,
      occurred_on: date,
      note: note.trim() || null,
    })
    setBusy(false)
    // After adding, clear the form for the next entry (keep kind and date).
    if (saved && !isEdit) {
      setAmount('')
      setCategoryId(null)
      setNote('')
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <div className="toggle">
        <button type="button" className={kind === 'expense' ? 'on expense' : ''}
          onClick={() => switchKind('expense')}>Expense</button>
        <button type="button" className={kind === 'income' ? 'on income' : ''}
          onClick={() => switchKind('income')}>Income</button>
      </div>

      {/* inputMode="decimal" shows the number pad with a dot on iPhone */}
      <input className="amount" type="number" inputMode="decimal" step="0.01" min="0.01"
        placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required />

      <ul className="chips">
        {visibleCategories.map((c) => (
          <li key={c.id}>
            <button type="button" className={c.id === categoryId ? 'chip on' : 'chip'}
              onClick={() => setCategoryId(c.id)}>
              {c.icon} {c.name}
            </button>
          </li>
        ))}
      </ul>

      <div className="row gap">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <input placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <div className="row gap">
        <button type="submit" disabled={busy || !categoryId}>
          {isEdit ? 'Save changes' : 'Add'}
        </button>
        {isEdit && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
