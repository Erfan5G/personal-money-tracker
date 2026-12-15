// Format a number as money, e.g. 1234.5 -> "$1,234.50".
const formatter = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })

export function formatMoney(amount) {
  return formatter.format(amount)
}
