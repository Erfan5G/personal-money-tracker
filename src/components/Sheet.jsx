// Bottom sheet: a panel that slides up from the bottom of the screen, like
// the share sheet on iPhone. Tap the dark area behind it to close it.
import { useEffect } from 'react'
import Icon from './Icon'

export default function Sheet({ title, onClose, children }) {
  // Close with the Escape key on a computer.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
