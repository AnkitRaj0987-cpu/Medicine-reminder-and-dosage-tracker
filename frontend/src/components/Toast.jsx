import { useEffect } from 'react'
import { IconCheck } from './icons'

/**
 * Lightweight toast notification.
 * Props:
 *   message  — string to display
 *   visible  — boolean controlling render/animation
 *   onClose  — callback fired after auto-dismiss
 *   duration — ms before auto-dismiss (default 3000)
 */
function Toast({ message, visible, onClose, duration = 3000 }) {
  useEffect(() => {
    if (!visible) return
    const timer = setTimeout(onClose, duration)
    return () => clearTimeout(timer)
  }, [visible, duration, onClose])

  if (!visible) return null

  return (
    <div className="toast-app" role="status" aria-live="polite" aria-atomic="true">
      <span className="toast-icon" aria-hidden="true">
        <IconCheck />
      </span>
      <span className="toast-message">{message}</span>
    </div>
  )
}

export default Toast
