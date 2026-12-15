// Saving plan math, kept separate from the UI so it is easy to read and test.

// How much a goal needs each month to hit its target date.
// Goals without a date return null (no deadline, no monthly target).
import { monthsUntil } from './dates'

export function monthlyNeeded(goal) {
  const remaining = Math.max(0, goal.target_amount - goal.saved_amount)
  if (!goal.target_date || remaining === 0) return remaining === 0 ? 0 : null
  return remaining / monthsUntil(goal.target_date)
}

export function progress(saved, target) {
  return target > 0 ? Math.min(1, saved / target) : 0
}
