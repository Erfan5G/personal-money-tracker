// The month at a glance: what's left in big numbers, with money in and out below.
import { formatMoney } from '../lib/money'

export default function MonthSummary({ transactions }) {
  const income = sum(transactions, 'income')
  const expenses = sum(transactions, 'expense')
  const net = income - expenses

  return (
    <section className="hero">
      <span>Left this month</span>
      <strong>{formatMoney(net)}</strong>
      <div className="hero-split">
        <div><span>In</span><b>{formatMoney(income)}</b></div>
        <div><span>Out</span><b>{formatMoney(expenses)}</b></div>
      </div>
    </section>
  )
}

function sum(transactions, kind) {
  return transactions
    .filter((t) => t.kind === kind)
    .reduce((total, t) => total + Number(t.amount), 0)
}
