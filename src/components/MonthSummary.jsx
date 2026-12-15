// Three numbers for the selected month: money in, money out, and what's left.
import { formatMoney } from '../lib/money'

export default function MonthSummary({ transactions }) {
  const income = sum(transactions, 'income')
  const expenses = sum(transactions, 'expense')
  const net = income - expenses

  return (
    <div className="summary">
      <div><span className="muted">In</span><strong className="income">{formatMoney(income)}</strong></div>
      <div><span className="muted">Out</span><strong className="expense">{formatMoney(expenses)}</strong></div>
      <div><span className="muted">Left</span><strong className={net < 0 ? 'expense' : ''}>{formatMoney(net)}</strong></div>
    </div>
  )
}

function sum(transactions, kind) {
  return transactions
    .filter((t) => t.kind === kind)
    .reduce((total, t) => total + Number(t.amount), 0)
}
