// Horizontal bar. Turns amber near the limit and red over it,
// unless `good` is set (for savings, where more is better).
export default function ProgressBar({ value, max, good = false, light = false }) {
  const ratio = max > 0 ? value / max : 0
  let tone = 'ok'
  if (!good && ratio >= 1) tone = 'over'
  else if (!good && ratio >= 0.8) tone = 'warn'

  return (
    <div className={`bar ${light ? 'light' : ''}`}>
      <div className={`fill ${tone}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
    </div>
  )
}
