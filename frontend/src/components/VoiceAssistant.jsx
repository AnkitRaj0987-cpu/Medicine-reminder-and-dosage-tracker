import { useEffect } from 'react'
import { useVoiceAssistant } from '../hooks/useVoiceAssistant'
import VoiceButton from './VoiceButton'
import AssistantPanel from './AssistantPanel'

/**
 * VoiceAssistant — root wrapper.
 *
 * Props:
 *   externalOpen              — boolean; when true, opens the panel (Navbar/Sidebar trigger)
 *   onExternalOpenConsumed    — callback: called after externalOpen is consumed
 *   onMarkTaken(id)           — real state mutation
 *   onMarkMissed(id)          — real state mutation
 *   findMedicineByName(name)  — lookup helper
 *   showToast(msg)            — dashboard toast
 */
function VoiceAssistant({
  externalOpen           = false,
  onExternalOpenConsumed = () => {},
  onMarkTaken            = () => {},
  onMarkMissed           = () => {},
  findMedicineByName     = () => null,
  showToast              = () => {},
}) {
  const va = useVoiceAssistant({
    onMarkTaken,
    onMarkMissed,
    findMedicineByName,
    showToast,
  })

  // Honour external open signal (from Navbar "Medora AI" button)
  useEffect(() => {
    if (externalOpen && !va.open) {
      va.openPanel()
      onExternalOpenConsumed()
    }
  }, [externalOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <VoiceButton
        onClick={va.openPanel}
        micStatus={va.micStatus}
        panelOpen={va.open}
      />

      {va.open && (
        <div className="va-backdrop" onClick={va.closePanel} aria-hidden="true" />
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
