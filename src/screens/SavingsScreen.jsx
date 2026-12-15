// "Savings" tab: savings goals and a monthly saving plan.
import { useCallback, useEffect, useState } from 'react'
import * as api from '../lib/api'
import { formatMoney } from '../lib/money'
import { dayLabel } from '../lib/dates'
import { monthlyNeeded } from '../lib/plan'
import ProgressBar from '../components/ProgressBar'

export default function SavingsScreen({ transactions, onError }) {
  const [goals, setGoals] = useState([])
  const [showForm, setShowForm] = useState(false)

  const reload = useCallback(
    () => api.getGoals().then(setGoals).catch((e) => onError(e.message)),
    [onError],
  )
  useEffect(() => { reload() }, [reload])

  // What is left over this month (income - expenses) is what you can save.
  const leftThisMonth = transactions.reduce(
    (sum, t) => sum + (t.kind === 'income' ? 1 : -1) * Number(t.amount), 0)
  const neededPerMonth = goals.reduce((sum, g) => sum + (monthlyNeeded(g) ?? 0), 0)
  const gap = leftThisMonth - neededPerMonth

  async function run(action) {
    try {
      await action()
      await reload()
    } catch (e) {
      onError(e.message)
    }
  }

  return (
    <>
      <section className="hero">
        <span>Your saving plan</span>
        <strong>{formatMoney(neededPerMonth)} <small>/ month</small></strong>
        <p>
          {goals.length === 0
            ? 'Add a goal to get a monthly plan.'
            : gap >= 0
              ? `On track: this month you have ${formatMoney(leftThisMonth)} left, ${formatMoney(gap)} more than your goals need.`
              : `Short by ${formatMoney(-gap)} this month. Check your budgets for places to cut back.`}
        </p>
      </section>

      {goals.map((g) => (
        <GoalCard key={g.id} goal={g}
          onAdd={(amount) => run(() => api.updateGoal(g.id, { saved_amount: Number(g.saved_amount) + amount }))}
          onDelete={() => window.confirm(`Delete "${g.name}"?`) && run(() => api.deleteGoal(g.id))} />
      ))}

      {showForm
        ? <GoalForm onCancel={() => setShowForm(false)}
            onSave={(goal) => run(async () => { await api.addGoal(goal); setShowForm(false) })} />
        : <button className="wide" onClick={() => setShowForm(true)}>+ New goal</button>}
    </>
  )
}

function GoalCard({ goal, onAdd, onDelete }) {
  const [amount, setAmount] = useState('')
  const perMonth = monthlyNeeded(goal)
  const done = goal.saved_amount >= goal.target_amount

  return (
    <div className="panel goal">
      <div className="row">
        <strong>{goal.name}</strong>
        <button className="link danger" onClick={onDelete} aria-label="Delete goal">✕</button>
      </div>
      <div className="row muted small">
        <span>{formatMoney(goal.saved_amount)} of {formatMoney(goal.target_amount)}</span>
        {goal.target_date && <span>by {dayLabel(goal.target_date)}</span>}
      </div>
      <ProgressBar value={Number(goal.saved_amount)} max={Number(goal.target_amount)} good />
      <p className="small">
        {done ? '🎉 Goal reached!' : perMonth !== null ? `Save ${formatMoney(perMonth)} a month to make it.` : 'No deadline set.'}
      </p>
      {!done && (
        <form className="row gap" onSubmit={(e) => { e.preventDefault(); onAdd(Number(amount)); setAmount('') }}>
          <input type="number" inputMode="decimal" step="0.01" min="0.01" placeholder="Amount"
            value={amount} onChange={(e) => setAmount(e.target.value)} required />
          <button type="submit">Add savings</button>
        </form>
      )}
    </div>
  )
}

function GoalForm({ onSave, onCancel }) {
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [date, setDate] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    onSave({ name: name.trim(), target_amount: Number(target), target_date: date || null })
  }

  return (
    <form className="panel stack" onSubmit={handleSubmit}>
      <strong>New savings goal</strong>
      <input placeholder="Name, e.g. Emergency fund" value={name} onChange={(e) => setName(e.target.value)} required />
      <input type="number" inputMode="decimal" step="0.01" min="1" placeholder="Target amount"
        value={target} onChange={(e) => setTarget(e.target.value)} required />
      <label className="muted small">Target date (optional)
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <div className="row gap">
        <button type="submit">Save goal</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
