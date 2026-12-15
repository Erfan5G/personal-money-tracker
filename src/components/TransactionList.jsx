// List of transactions grouped by day. Tap a row to edit it.
import { dayLabel } from '../lib/dates'
import { formatMoney } from '../lib/money'

export default function TransactionList({ transactions, categories, onEdit, onDelete }) {
  if (transactions.length === 0) {
    return <p className="muted center-text">No transactions this month yet.</p>
  }

  // Look up a category by id quickly.
  const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]))

  // Group into { '2026-12-15': [...], '2026-12-14': [...] }.
  // Transactions arrive sorted newest first, so groups stay in order.
  const byDay = {}
  for (const t of transactions) {
    byDay[t.occurred_on] ??= []
    byDay[t.occurred_on].push(t)
  }

  return (
    <div>
      {Object.entries(byDay).map(([day, items]) => (
        <section key={day}>
          <h3 className="day">{dayLabel(day)}</h3>
          <ul className="list">
            {items.map((t) => {
              const category = categoryById[t.category_id]
              return (
                <li key={t.id} onClick={() => onEdit(t)}>
                  <span className="icon">{category?.icon ?? '❔'}</span>
                  <span className="grow">
                    {category?.name ?? 'Uncategorized'}
                    {t.note && <small className="muted"> · {t.note}</small>}
                  </span>
                  <span className={t.kind}>
                    {t.kind === 'expense' ? '−' : '+'}{formatMoney(t.amount)}
                  </span>
                  <button className="link danger" aria-label="Delete"
                    onClick={(e) => { e.stopPropagation(); onDelete(t) }}>✕</button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
