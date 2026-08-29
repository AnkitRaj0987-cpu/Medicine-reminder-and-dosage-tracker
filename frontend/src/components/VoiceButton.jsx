import { IconMic } from './icons'

/**
 * VoiceButton — floating action button that opens the assistant panel.
 * Props:
 *   onClick    — callback to open the panel
 *   micStatus  — 'idle' | 'listening' | 'processing' | 'error' | 'unsupported'
 *   panelOpen  — boolean; hides the button when panel is open
 */
function VoiceButton({ onClick, micStatus, panelOpen }) {
  if (panelOpen) return null

  const isListening  = micStatus === 'listening'
  const isProcessing = micStatus === 'processing'

  let label = 'Open Medora Assistant'
  if (isListening)  label = 'Listening\u2026 Click to open'
  if (isProcessing) label = 'Processing\u2026'

  return (
    <button
      type="button"
      className={`va-fab${isListening ? ' va-fab--listening' : ''}${isProcessing ? ' va-fab--processing' : ''}`}
      onClick={onClick}
      aria-label={label}
      title="Medora Assistant"
    >
      <IconMic />
      <span className="va-fab-label" aria-hidden="true">Assistant</span>
      {isListening && <span className="va-fab-pulse" aria-hidden="true" />}
    </button>
  )
}

export default VoiceButton
