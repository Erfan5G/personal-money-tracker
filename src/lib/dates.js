// Small date helpers. Dates are stored as 'YYYY-MM-DD' strings (local time).

export function toISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function today() {
  return toISODate(new Date())
}

// First and last day of the month that `date` is in.
export function monthRange(date) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1)
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  return { from: toISODate(first), to: toISODate(last) }
}

export function monthLabel(date) {
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

// 'YYYY-MM-DD' -> 'Mon, Dec 15'. Adding T00:00 keeps it in local time.
export function dayLabel(isoDate) {
  return new Date(`${isoDate}T00:00`).toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
  })
}

// Whole months from today until `isoDate` (at least 1, so we never divide by 0).
export function monthsUntil(isoDate) {
  const now = new Date()
  const end = new Date(`${isoDate}T00:00`)
  const months = (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth())
  return Math.max(1, months)
}
