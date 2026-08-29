import { useCallback, useEffect, useRef, useState } from 'react'

// ─── Mock response engine ─────────────────────────────────────────────────────
//
// THIS IS THE SWAP POINT for the future n8n / API integration.
//
// Current: pattern-match → canned reply + optional action callback.
// Future:  const res = await axios.post('/api/assistant', { message })
//          return { reply: res.data.reply, action: res.data.action }
//
// The hook calls getAssistantResponse(text, actions) where `actions` is
// the object of real state-mutating callbacks passed in from Dashboard.
// When the backend is wired in, replace only this function's body.
//

// Helper: capitalise first letter of matched medicine name
function _cap(word = '') {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
}

// Parse time input from "9pm", "9:00 PM", "21:00" into display string
function _fmtTime(raw = '') {
  const clean = raw.trim()
  // Handle 24h e.g. "21:00"
  const h24 = clean.match(/^(\d{1,2}):(\d{2})$/)
  if (h24) {
    const h = parseInt(h24[1], 10)
    const m = h24[2]
    const period = h >= 12 ? 'PM' : 'AM'
    const hour = h % 12 || 12
    return `${hour}:${m} ${period}`
  }
  // Handle "9pm" / "9 pm"
  const hAmpm = clean.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i)
  if (hAmpm) {
    const h = parseInt(hAmpm[1], 10)
    const m = hAmpm[2] || '00'
    return `${h}:${m} ${hAmpm[3].toUpperCase()}`
  }
  return clean || 'scheduled time'
}

async function getAssistantResponse(userMessage, actions) {
  // Simulate realistic network latency for demo feel
  await new Promise((r) => setTimeout(r, 700 + Math.random() * 400))

  const text = userMessage.trim()

  // ── "I have taken / I took <medicine>" ──────────────────────────────────
  const takenMatch = text.match(
    /(?:i(?:'ve)?(?:\s+have)?\s+taken?|i\s+took|mark\s+(\w+)\s+(?:as\s+)?taken?)\s+(\w+)/i,
  ) || text.match(/(?:taken?|took)\s+(\w+)/i)

  if (takenMatch) {
    const medName = takenMatch[2] || takenMatch[1]
    const medicine = actions.findMedicineByName(medName)
    if (medicine) {
      if (medicine.status === 'taken') {
        return `${medicine.name} is already marked as taken today.`
      }
      actions.onMarkTaken(medicine.id)
      return `\u2713 Got it! ${medicine.name} has been recorded as taken. Keep it up!`
    }
    return `I couldn\u2019t find \u201C${_cap(medName)}\u201D in your schedule. Check the spelling or add it via \u201CAdd medicine\u201D.`
  }

  // ── "I missed <medicine>" ────────────────────────────────────────────────
  const missedMatch = text.match(
    /(?:i\s+missed?|forgot?\s+to\s+take|skip+ed?)\s+(\w+)/i,
  )
  if (missedMatch) {
    const medName = missedMatch[1]
    const medicine = actions.findMedicineByName(medName)
    if (medicine) {
      if (medicine.status === 'missed') {
        return `${medicine.name} is already marked as missed.`
      }
      actions.onMarkMissed(medicine.id)
      return `Understood. ${medicine.name} has been marked as missed. Try to stay on schedule.`
    }
    return `I couldn\u2019t find \u201C${_cap(medName)}\u201D in your schedule.`
  }

  // ── "When is my next medicine / dose" ───────────────────────────────────
  if (/next\s+(dose|medicine|medication|pill)|when\s+is\s+my\s+next|what.{0,10}next/i.test(text)) {
    const upcoming = actions.getUpcoming()
    if (upcoming) {
      return `Your next dose is ${upcoming.name} ${upcoming.dosage.split('\u00b7')[0].trim()} at ${upcoming.time}.`
    }
    return 'You have no more upcoming doses scheduled for today. Great job!'
  }

  // ── "What medicines are due / pending" ───────────────────────────────────
  if (/pending|due|what.{0,15}medicines|show.{0,10}medicines/i.test(text)) {
    const pending = actions.getPending()
    if (!pending.length) return 'All clear \u2014 no pending or missed doses right now!'
    const list = pending.map((m) => `${m.name} (${m.time})`).join(', ')
    return `Doses needing attention: ${list}.`
  }

  // ── "How am I doing / adherence / progress" ──────────────────────────────
  if (/how\s+am\s+i\s+doing|adherence|progress|stats/i.test(text)) {
    const s = actions.getStats()
    return `You\u2019ve taken ${s.taken} of ${s.total} doses today \u2014 ${s.adherence}% adherence. ${
      s.adherence >= 80
        ? 'Excellent work!'
        : s.adherence >= 50
        ? 'Good progress, keep going!'
        : 'A few doses still need attention.'
    }`
  }

  // ── "Remind me later / snooze" ───────────────────────────────────────────
  if (/remind\s+me|snooze|later/i.test(text)) {
    return 'Sure, I\u2019ll remind you again shortly.'
  }

  // ── Greetings ────────────────────────────────────────────────────────────
  if (/^(hello|hi|hey|good\s+(morning|afternoon|evening))/i.test(text)) {
    return 'Hello! I\u2019m Medora Assistant. Ask me about your doses, or say \u201CI took Metformin\u201D to log a dose.'
  }

  // ── Thanks ───────────────────────────────────────────────────────────────
  if (/thank/i.test(text)) {
    return 'You\u2019re welcome! Stay on track with your medication.'
  }

  // ── Fallback ─────────────────────────────────────────────────────────────
  return `I heard: \u201C${text}\u201D. Try saying \u201CI took Aspirin\u201D, \u201CI missed Amoxicillin\u201D, or \u201CWhat\u2019s my next dose?\u201D`
}

// ─── Speech Recognition ───────────────────────────────────────────────────────
function createRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SR) return null
  const r = new SR()
  r.continuous = false
  r.interimResults = false
  r.lang = 'en-US'
  return r
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
//
// Props expected by this hook (passed from Dashboard via VoiceAssistant):
//   onMarkTaken(id)         — mark medicine as taken in shared state
//   onMarkMissed(id)        — mark medicine as missed in shared state
//   findMedicineByName(n)   — find medicine object by partial name
//   getUpcoming()           — return first upcoming medicine
//   getPending()            — return all pending/missed medicines
//   getStats()              — return { taken, total, adherence }
//   showToast(msg)          — fire dashboard toast
//
export function useVoiceAssistant({
  onMarkTaken   = () => {},
  onMarkMissed  = () => {},
  findMedicineByName = () => null,
  getUpcoming   = () => null,
  getPending    = () => [],
  getStats      = () => ({ taken: 0, total: 0, adherence: 0 }),
  showToast     = () => {},
} = {}) {
  const [open, setOpen]           = useState(false)
  const [messages, setMessages]   = useState([])
  const [inputText, setInputText] = useState('')
  const [micStatus, setMicStatus] = useState('idle')
  const recognitionRef            = useRef(null)
  const messagesEndRef            = useRef(null)

  // Speech Recognition support detection
  useEffect(() => {
    if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
      setMicStatus('unsupported')
    }
  }, [])

  // Auto-scroll conversation
  useEffect(() => {
    if (open) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  // Welcome message on first open
  useEffect(() => {
    if (open && messages.length === 0) {
      pushMessage(
        'assistant',
        'Hi! I\u2019m Medora Assistant. Try saying \u201CI took Metformin\u201D, \u201CI missed Aspirin\u201D, or \u201CWhat\u2019s my next dose?\u201D',
      )
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Helpers ────────────────────────────────────────────────────────────
  function pushMessage(role, text) {
    setMessages((prev) => [
      ...prev,
      {
        id:        `${role}-${Date.now()}-${Math.random()}`,
        role,
        text,
        timestamp: new Date(),
      },
    ])
  }

  // ── Core send ──────────────────────────────────────────────────────────
  // This is the single call-site for both text and voice input.
  // The `actions` object is the bridge between the assistant and real state.
  // Replace getAssistantResponse() body to swap in the real API.
  const handleSend = useCallback(
    async (text) => {
      const trimmed = text.trim()
      if (!trimmed || micStatus === 'processing') return

      pushMessage('user', trimmed)
      setInputText('')
      setMicStatus('processing')

      const actions = {
        onMarkTaken,
        onMarkMissed,
        findMedicineByName,
        getUpcoming,
        getPending,
        getStats,
      }

      try {
        const reply = await getAssistantResponse(trimmed, actions)
        pushMessage('assistant', reply)
        // Surface the assistant reply as a dashboard toast too
        showToast(`Assistant: ${reply.slice(0, 60)}${reply.length > 60 ? '\u2026' : ''}`)
      } catch {
        pushMessage('assistant', 'Something went wrong. Please try again.')
      } finally {
        setMicStatus('idle')
      }
    },
    [micStatus, onMarkTaken, onMarkMissed, findMedicineByName, getUpcoming, getPending, getStats, showToast],
  )

  const handleTextSubmit = useCallback(
    (e) => {
      e.preventDefault()
      handleSend(inputText)
    },
    [inputText, handleSend],
  )

  // ── Microphone ─────────────────────────────────────────────────────────
  const startListening = useCallback(() => {
    if (micStatus !== 'idle') return
    const recognition = createRecognition()
    if (!recognition) { setMicStatus('unsupported'); return }

    recognitionRef.current = recognition
    setMicStatus('listening')

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      setMicStatus('idle')
      handleSend(transcript)
    }
    recognition.onerror = (e) => {
      console.warn('[VoiceAssistant]', e.error)
      setMicStatus(e.error === 'not-allowed' ? 'error' : 'idle')
    }
    recognition.onend = () => {
      setMicStatus((s) => (s === 'listening' ? 'idle' : s))
    }
    recognition.start()
  }, [micStatus, handleSend])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    setMicStatus('idle')
  }, [])

  const toggleMic = useCallback(() => {
    if (micStatus === 'listening') stopListening()
    else startListening()
  }, [micStatus, startListening, stopListening])

  // ── Panel open / close ─────────────────────────────────────────────────
  const openPanel = useCallback(() => setOpen(true), [])
  const closePanel = useCallback(() => {
    recognitionRef.current?.stop()
    setOpen(false)
    setMicStatus((s) => (s === 'listening' ? 'idle' : s))
  }, [])

  return {
    open, openPanel, closePanel,
    messages, messagesEndRef,
    inputText, setInputText, handleTextSubmit,
    micStatus, toggleMic,
  }
}
