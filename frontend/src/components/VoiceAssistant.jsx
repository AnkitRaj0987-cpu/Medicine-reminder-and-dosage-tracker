import { useVoiceAssistant } from '../hooks/useVoiceAssistant'
import VoiceButton from './VoiceButton'
import AssistantPanel from './AssistantPanel'

/**
 * VoiceAssistant — root wrapper.
 *
 * Receives real state-action callbacks from Dashboard so voice commands
 * can actually mutate medicine state (mark taken, mark missed, etc.).
 *
 * Props:
 *   onMarkTaken(id)          — called when user says "I took <medicine>"
 *   onMarkMissed(id)         — called when user says "I missed <medicine>"
 *   findMedicineByName(name) — returns medicine object by partial name
 *   showToast(msg)           — fires dashboard toast notification
 *
 * When the real n8n/API backend is ready, these callbacks will be replaced
 * by API responses inside useVoiceAssistant's getAssistantResponse function.
 */
function VoiceAssistant({
  onMarkTaken        = () => {},
  onMarkMissed       = () => {},
  findMedicineByName = () => null,
  showToast          = () => {},
}) {
  // Build the derived helpers expected by the hook from the callbacks
  // (the hook doesn't import useAppState directly — it stays UI-only)
  const va = useVoiceAssistant({
    onMarkTaken,
    onMarkMissed,
    findMedicineByName,
    showToast,
  })

  return (
    <>
      <VoiceButton
        onClick={va.openPanel}
        micStatus={va.micStatus}
        panelOpen={va.open}
      />

      {va.open && (
        <div
          className="va-backdrop"
          onClick={va.closePanel}
          aria-hidden="true"
        />
      )}

      <AssistantPanel
        open={va.open}
        onClose={va.closePanel}
        messages={va.messages}
        messagesEndRef={va.messagesEndRef}
        inputText={va.inputText}
        setInputText={va.setInputText}
        handleTextSubmit={va.handleTextSubmit}
        micStatus={va.micStatus}
        toggleMic={va.toggleMic}
      />
    </>
  )
}

export default VoiceAssistant
