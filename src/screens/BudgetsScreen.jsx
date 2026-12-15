// "Budgets" tab: a monthly limit per expense category, with how much is used.
import { useEffect, useState } from 'react'
import * as api from '../lib/api'
import { formatMoney } from '../lib/money'
import ProgressBar from '../components/ProgressBar'

export default function BudgetsScreen({ categories, transactions, onError }) {
  const [budgets, setBudgets] = useState([])
  const [editingId, setEditingId] = useState(null) // category being edited
  const [draft, setDraft] = useState('')

  useEffect(() => {
    api.getBudgets().then(setBudgets).catch((e) => onError(e.message))
  }, [onError])

  // Spending per category this month: { categoryId: total }
  const spent = {}
  for (const t of transactions) {
    if (t.kind === 'expense') spent[t.category_id] = (spent[t.category_id] ?? 0) + Number(t.amount)
  }

  const budgetByCategory = Object.fromEntries(budgets.map((b) => [b.category_id, b]))
  const expenseCategories = categories.filter((c) => c.kind === 'expense')

  const totalLimit = budgets.reduce((sum, b) => sum + Number(b.monthly_limit), 0)
  const totalSpentInBudgets = budgets.reduce((sum, b) => sum + (spent[b.category_id] ?? 0), 0)

  function startEdit(category) {
    setEditingId(category.id)
    setDraft(budgetByCategory[category.id]?.monthly_limit ?? '')
  }

  async function save(category) {
    try {
      const existing = budgetByCategory[category.id]
      if (draft === '' || Number(draft) === 0) {
        if (existing) await api.deleteBudget(existing.id) // empty = remove budget
      } else {
        await api.saveBudget(category.id, Number(draft))
      }
      setBudgets(await api.getBudgets())
      setEditingId(null)
    } catch (e) {
      onError(e.message)
    }
  }

  return (
    <>
      <section className="hero">
        <span>Budgeted this month</span>
        <strong>{formatMoney(totalSpentInBudgets)} <small>of {formatMoney(totalLimit)}</small></strong>
        <ProgressBar value={totalSpentInBudgets} max={totalLimit} light />
      </section>

      <p className="muted small">Tap a category to set its monthly limit. Leave it empty to remove it.</p>

      <ul className="list">
        {expenseCategories.map((c) => {
          const budget = budgetByCategory[c.id]
          const used = spent[c.id] ?? 0
          const isEditing = editingId === c.id

          return (
            <li key={c.id} className="budget" onClick={() => !isEditing && startEdit(c)}>
              <div className="row">
                <span><span className="icon">{c.icon}</span> {c.name}</span>
                {isEditing ? (
                  <form className="row gap inline" onSubmit={(e) => { e.preventDefault(); save(c) }}>
                    <input type="number" inputMode="decimal" step="0.01" min="0" autoFocus
                      placeholder="Limit" value={draft} onChange={(e) => setDraft(e.target.value)} />
                    <button type="submit">Save</button>
                  </form>
                ) : (
                  <span className="muted small">
                    {formatMoney(used)}{budget && ` / ${formatMoney(budget.monthly_limit)}`}
                  </span>
                )}
              </div>
              {budget && !isEditing && <ProgressBar value={used} max={Number(budget.monthly_limit)} />}
              {budget && !isEditing && <Remaining used={used} limit={Number(budget.monthly_limit)} />}
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Remaining({ used, limit }) {
  const left = limit - used
  return left >= 0
    ? <small className="muted">{formatMoney(left)} left</small>
    : <small className="expense">{formatMoney(-left)} over budget</small>
}
