import { useCallback, useMemo, useState } from 'react'
import {
  initialHistory,
  initialMedicines,
  initialNotifications,
  initialCatalogue,
  initialCaregiver,
  initialProfile,
  initialSettings,
} from '../data/mockDashboard'

// ─── useAppState ──────────────────────────────────────────────────────────────
//
// Single source of truth for the entire frontend demo.
// Consumed by Dashboard, History, Navbar (via prop-drilling or context).
//
// Future backend swap points are clearly marked with:
//   // ── API SWAP ──
//
// Every action that currently mutates local state will instead call an
// axios endpoint and use the server response as the new source of truth.
//
export function useAppState() {
  const [medicines, setMedicines]         = useState(initialMedicines)
  const [history, setHistory]             = useState(initialHistory)
  const [notifications, setNotifications] = useState(initialNotifications)
  const [catalogue, setCatalogue]         = useState(initialCatalogue)
  const [caregiver, setCaregiver]         = useState(initialCaregiver)
  const [profile, setProfile]             = useState(initialProfile)
  const [settings, setSettings]           = useState(initialSettings)

  // ── Derived stats ──────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total     = medicines.length
    const taken     = medicines.filter((m) => m.status === 'taken').length
    const pending   = medicines.filter(
      (m) => m.status === 'pending' || m.status === 'missed',
    ).length
    const adherence = total ? Math.round((taken / total) * 100) : 0
    return { total, taken, pending, adherence }
  }, [medicines])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  )

  // ── Helpers ────────────────────────────────────────────────────────────────
  function _nowTime() {
    return new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function _todayISO() {
    return new Date().toISOString().split('T')[0]
  }

  function _todayLabel() {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    })
  }

  function _pushNotification(type, title, body) {
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        type,
        title,
        body,
        time: _nowTime(),
        read: false,
      },
      ...prev,
    ])
  }

  function _pushHistory(medicine, status, takenTime = null) {
    setHistory((prev) => [
      {
        id: `h-today-${medicine.id}-${Date.now()}`,
        medicineName: medicine.name,
        dosage: medicine.dosage,
        scheduledTime: medicine.time,
        takenTime,
        date: _todayISO(),
        dateLabel: 'Today',
        status,
      },
      ...prev,
    ])
  }

  // ── markTaken ──────────────────────────────────────────────────────────────
  // ── API SWAP: replace setMedicines with axios.patch('/api/medicines/:id', { status:'taken' })
  const markTaken = useCallback((id) => {
    setMedicines((current) =>
      current.map((m) =>
        m.id === id
          ? { ...m, status: 'taken', instruction: 'Logged just now' }
          : m,
      ),
    )

    const med = medicines.find((m) => m.id === id)
    if (!med) return

    const takenTime = _nowTime()

    // Push to history
    _pushHistory(med, 'taken', takenTime)

    // Push notification
    _pushNotification(
      'taken',
      'Dose recorded',
      `${med.name} ${med.dosage.split('\u00b7')[0].trim()} was marked as taken at ${takenTime}.`,
    )
  }, [medicines]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── markMissed ─────────────────────────────────────────────────────────────
  // ── API SWAP: axios.patch('/api/medicines/:id', { status:'missed' })
  const markMissed = useCallback((id) => {
    setMedicines((current) =>
      current.map((m) =>
        m.id === id ? { ...m, status: 'missed' } : m,
      ),
    )

    const med = medicines.find((m) => m.id === id)
    if (!med) return

    _pushHistory(med, 'missed')
    _pushNotification(
      'missed',
      'Missed medication',
      `${med.name} ${med.dosage.split('\u00b7')[0].trim()} was scheduled for ${med.time}.`,
    )
  }, [medicines]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── addMedicine ────────────────────────────────────────────────────────────
  // ── API SWAP: axios.post('/api/medicines', medicineData)
  const addMedicine = useCallback((medicineData) => {
    setMedicines((current) => [...current, medicineData])
    _pushNotification(
      'info',
      'Medicine added',
      `${medicineData.name} has been added to your schedule.`,
    )
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── snooze ─────────────────────────────────────────────────────────────────
  // Returns new Set — caller maintains snoozedIds locally (UI-only concept)
  const snoozeAlert = useCallback((id, snoozedIds) => {
    return new Set([...snoozedIds, id])
  }, [])

  // ── Notifications ──────────────────────────────────────────────────────────
  // ── API SWAP: axios.patch('/api/notifications/read-all')
  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [])

  const markNotificationRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    )
  }, [])

  // ── Find helpers ───────────────────────────────────────────────────────────
  const findMedicineByName = useCallback(
    (name) => {
      const lower = name.toLowerCase().trim()
      return medicines.find((m) => m.name.toLowerCase().includes(lower))
    },
    [medicines],
  )

  // ── Catalogue: updateMedicine ──────────────────────────────────────────────
  // ── API SWAP: axios.put('/api/medicines/:id', data)
  const updateCatalogueItem = useCallback((id, updates) => {
    setCatalogue((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    )
    // Keep dashboard medicines in sync if same id
    setMedicines((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    )
  }, [])

  // ── Catalogue: addCatalogueItem ────────────────────────────────────────────
  // ── API SWAP: axios.post('/api/medicines', data)
  const addCatalogueItem = useCallback((item) => {
    setCatalogue((prev) => [...prev, item])
    // Also add to today's dashboard list as 'upcoming'
    setMedicines((prev) => [
      ...prev,
      { ...item, status: 'upcoming' },
    ])
    _pushNotification(
      'info',
      'Medicine added',
      `${item.name} has been added to your schedule.`,
    )
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Catalogue: deleteCatalogueItem ────────────────────────────────────────
  // ── API SWAP: axios.delete('/api/medicines/:id')
  const deleteCatalogueItem = useCallback((id) => {
    setCatalogue((prev) => prev.filter((m) => m.id !== id))
    setMedicines((prev) => prev.filter((m) => m.id !== id))
  }, [])

  // ── Caregiver actions ──────────────────────────────────────────────────────
  // ── API SWAP: axios.post('/api/caregiver/invite', { name, email, relationship })
  const inviteCaregiver = useCallback((data) => {
    setCaregiver({
      status: 'invited',
      name: data.name,
      email: data.email,
      relationship: data.relationship,
      invitedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    })
    _pushNotification(
      'info',
      'Caregiver invited',
      `An invitation has been sent to ${data.name} (${data.email}).`,
    )
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── API SWAP: axios.delete('/api/caregiver')
  const removeCaregiver = useCallback(() => {
    setCaregiver(initialCaregiver)
  }, [])

  // ── Profile update ─────────────────────────────────────────────────────────
  // ── API SWAP: axios.put('/api/profile', profileData)
  const updateProfile = useCallback((data) => {
    setProfile((prev) => ({ ...prev, ...data }))
  }, [])

  // ── Settings update ────────────────────────────────────────────────────────
  // ── API SWAP: axios.put('/api/settings', settingsData)
  const updateSetting = useCallback((group, key, value) => {
    setSettings((prev) => ({
      ...prev,
      [group]: { ...prev[group], [key]: value },
    }))
  }, [])

  return {
    // State
    medicines,
    history,
    notifications,
    stats,
    unreadCount,
    catalogue,
    caregiver,
    profile,
    settings,
    // Medicine actions (dashboard)
    markTaken,
    markMissed,
    addMedicine,
    snoozeAlert,
    // Catalogue actions (medicines page)
    addCatalogueItem,
    updateCatalogueItem,
    deleteCatalogueItem,
    // Notification actions
    markAllNotificationsRead,
    markNotificationRead,
    // Find helpers
    findMedicineByName,
    // Caregiver
    inviteCaregiver,
    removeCaregiver,
    // Profile + Settings
    updateProfile,
    updateSetting,
  }
}
