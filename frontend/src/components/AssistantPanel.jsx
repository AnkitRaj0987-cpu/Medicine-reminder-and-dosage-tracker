import { useEffect, useRef } from 'react'
import ChatMessage from './ChatMessage'
import { IconBot, IconMic, IconMicOff, IconSend, IconX } from './icons'

/**
 * AssistantPanel
 * Props: all from useVoiceAssistant hook.
 */
function AssistantPanel({
  open,
  onClose,
  messages,
  messagesEndRef,
  inputText,
  setInputText,
  handleTextSubmit,
  micStatus,
  toggleMic,
}) {
  const inputRef = useRef(null)

  // Focus text input when panel opens
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 80)
  }, [open])

  // Escape key closes panel
  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const isListening   = micStatus === 'listening'
  const isProcessing  = micStatus === 'processing'
  const isUnsupported = micStatus === 'unsupported'
  const isError       = micStatus === 'error'

  // Status bar below mic button
  const statusText =
    isListening   ? 'Listening\u2026' :
    isProcessing  ? 'Understanding you\u2026' :
    isError       ? 'Microphone access denied. Use the text input below.' :
    isUnsupported ? 'Voice input not supported in this browser. Type your message below.' :
    'How can I help with your medication?'

  const statusClass =
    isListening  ? 'va-status--listening'  :
    isProcessing ? 'va-status--processing' :
    isError      ? 'va-status--error'      : ''

  return (
    <div
      className="va-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="va-panel-title"
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="va-header">
        <div className="va-header-left">
          <span className="va-header-icon" aria-hidden="true"><IconBot /></span>
          <div>
            <h2 className="va-title" id="va-panel-title">Medora Assistant</h2>
            <p className="va-subtitle">Tell me about your medication.</p>
          </div>
        </div>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close Medora Assistant"
        >
          <IconX />
        </button>
      </div>

      {/* ── Conversation ───────────────────────────────────────── */}
      <div className="va-conversation" aria-live="polite" aria-label="Conversation">
        {messages.length === 0 ? (
          <div className="va-empty">
            <span className="va-empty-icon" aria-hidden="true"><IconBot /></span>
            <p className="va-empty-text">Start by speaking or typing a message.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ── Mic + status ───────────────────────────────────────── */}
      <div className="va-mic-area">
        <button
          type="button"
          className={`va-mic-btn${isListening ? ' va-mic-btn--listening' : ''}${isProcessing ? ' va-mic-btn--processing' : ''}`}
          onClick={toggleMic}
          disabled={isProcessing || isUnsupported || isError}
          aria-label={isListening ? 'Stop listening' : 'Start voice input'}
          aria-pressed={isListening}
        >
          {isListening ? <IconMicOff /> : <IconMic />}
          {isListening && <span className="va-mic-pulse" aria-hidden="true" />}
        </button>
        <p className={`va-status-text ${statusClass}`} aria-live="polite">
          {statusText}
        </p>
      </div>

      {/* ── Text input ─────────────────────────────────────────── */}
      <form className="va-input-row" onSubmit={handleTextSubmit}>
        <input
          ref={inputRef}
          type="text"
          className="form-control-app va-input"
          placeholder="Type your message\u2026"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isProcessing}
          aria-label="Message to Medora Assistant"
          autoComplete="off"
        />
        <button
          type="submit"
          className="btn-app btn-app-primary va-send-btn"
          disabled={!inputText.trim() || isProcessing}
          aria-label="Send message"
        >
          <IconSend />
        </button>
      </form>
    </div>
  )
}

export default AssistantPanel
