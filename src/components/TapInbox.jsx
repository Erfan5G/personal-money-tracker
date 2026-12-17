// "Recent tap purchases": Apple Pay payments the iPhone Shortcut logged that
// you haven't added yet. Tap one to add it, or ✕ to ignore it.
import { formatMoney } from '../lib/money'
import Icon from './Icon'

export default function TapInbox({ payments, onPick, onDismiss }) {
  if (payments.length === 0) return null

  return (
    <section>
      <h3 className="day tap-title"><Icon name="tap" size={16} /> Recent tap purchases · {payments.length}</h3>
      <ul className="list">
        {payments.map((p) => (
          <li key={p.id} onClick={() => onPick(p)}>
            <span className="tap-dot" />
            <span className="grow">
              {p.merchant ?? 'Apple Pay purchase'}
              <small className="muted"> · {timeAgo(p.paid_at)}{p.card ? ` · ${p.card}` : ''}</small>
            </span>
            <span className="expense">−{formatMoney(p.amount)}</span>
            <button className="link danger" aria-label="Ignore"
              onClick={(e) => { e.stopPropagation(); onDismiss(p) }}>✕</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

// "just now", "5 min ago", "3 h ago", or the date for older ones.
function timeAgo(isoTime) {
  const minutes = Math.round((Date.now() - new Date(isoTime)) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`
  return new Date(isoTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
