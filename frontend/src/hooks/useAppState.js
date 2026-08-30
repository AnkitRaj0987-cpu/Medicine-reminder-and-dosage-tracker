import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  fetchDashboard,
  fetchMedicines,
  fetchHistory,
  fetchNotifications,
  fetchCaregiver,
  fetchSettings,
  fetchUser,
  createMedicine    as apiCreateMedicine,
  updateMedicine    as apiUpdateMedicine,
  deleteMedicine    as apiDeleteMedicine,
  seedDemoMedicines as apiSeedDemo,
  postDoseTaken,
  postDoseSnooze,
  postDoseMissed,
  markNotificationRead  as apiMarkNotifRead,
  markAllNotificationsRead as apiMarkAllNotifRead,
  inviteCaregiver   as apiInviteCaregiver,
  removeCaregiver   as apiRemoveCaregiver,
  saveUser          as apiSaveUser,
  saveSettings      as apiSaveSettings,
  withClientId,
} from '../api'

// ─── Fallback shapes (used while loading, or if backend is unreachable) ────────
const FALLBACK_USER     = { fullName: 'Loading…', name: 'Loading', email: '', role: 'Patient' }
const FALLBACK_SETTINGS = {
  reminders:     { medicationReminders: true, missedDoseReminders: true, upcomingDoseReminders: true },
  notifications: { inAppNotifications: true, doseTakenConfirmations: true, caregiverUpdates: true },
}
const FALLBACK_CAREGIVER = { status: 'none', name: '', email: '', relationship: '', invitedAt: null }

// ─── useAppState ──────────────────────────────────────────────────────────────
export function useAppState() {
  // ── Core data state ────────────────────────────────────────────────────────
  const [medicines,      setMedicines]      = useState([])
  const [catalogue,      setCatalogue]      = useState([])
  const [history,        setHistory]        = useState([])
  const [notifications,  setNotifications]  = useState([])
  const [caregiver,      setCaregiver]      = useState(FALLBACK_CAREGIVER)
  const [profile,        setProfile]        = useState(FALLBACK_USER)
  const [settings,       setSettings]       = useState(FALLBACK_SETTINGS)

  // ── Loading / error state ──────────────────────────────────────────────────
  const [loading,  setLoading]  = useState(true)
  const [apiError, setApiError] = useState(null)

  // ── UI intent flags (Navbar/Sidebar → Dashboard) ───────────────────────────
  const [liveSync,             setLiveSync]             = useState(false)
  const [addMedicineIntent,    setAddMedicineIntent]    = useState(false)
  const [openAssistantIntent,  setOpenAssistantIntent]  = useState(false)

  const toggleLiveSync     = useCallback(() => setLiveSync((v) => !v), [])
  const triggerAddMedicine = useCallback(() => setAddMedicineIntent(true),  [])
  const clearAddMedicine   = useCallback(() => setAddMedicineIntent(false), [])
  const triggerAssistant   = useCallback(() => setOpenAssistantIntent(true),  [])
  const clearAssistant     = useCallback(() => setOpenAssistantIntent(false), [])

  // ── Prevent stale-closure issues in callbacks ──────────────────────────────
  const medicinesRef = useRef(medicines)
  useEffect(() => { medicinesRef.current = medicines }, [medicines])

  // ═══════════════════════════════════════════════════════════════════════════
  // INITIAL LOAD — fetch everything from backend in parallel
  // ═══════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    let cancelled = false

    async function loadAll() {
      setLoading(true)
      setApiError(null)
      try {
        const [dash, hist, notifs, cgData, sets, user] = await Promise.all([
          fetchDashboard(),
          fetchHistory(30),
          fetchNotifications(),
          fetchCaregiver(),
          fetchSettings(),
          fetchUser(),
        ])
        if (cancelled) return

        // Dashboard gives us today's medicines + stats
        setMedicines(withClientId(dash.medicines || []))

        const meds = await fetchMedicines()
        if (!cancelled) {
          let catalogue = meds || []
          // Seed fictional demo medicines for brand-new accounts (zero medicines)
          if (catalogue.length === 0) {
            try {
              const seeded = await apiSeedDemo()
              if (seeded?.seeded && seeded.medicines?.length) {
                catalogue = seeded.medicines
                // Reload dashboard so today's doses include the seeded medicines
                const freshDash = await fetchDashboard()
                if (!cancelled && freshDash?.medicines) {
                  setMedicines(withClientId(freshDash.medicines))
                }
              }
            } catch {
              // Demo seed is best-effort; ignore errors
            }
          }
          setCatalogue(withClientId(catalogue))
        }

        setHistory(hist      || [])
        setNotifications(notifs || [])
        setCaregiver(cgData?.caregiver || FALLBACK_CAREGIVER)
        setProfile(user      || FALLBACK_USER)
        setSettings(sets     || FALLBACK_SETTINGS)
      } catch (err) {
        if (!cancelled) {
          console.error('Medora: backend unreachable, using empty state.', err.message)
          setApiError(err.message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadAll()
    return () => { cancelled = true }
  }, [])

  // ═══════════════════════════════════════════════════════════════════════════
  // DERIVED STATS — computed from live medicines array
  // ═══════════════════════════════════════════════════════════════════════════
  const stats = useMemo(() => {
    const total     = medicines.length
    const taken     = medicines.filter((m) => m.status === 'taken').length
    const pending   = medicines.filter((m) => m.status === 'pending' || m.status === 'missed').length
    const adherence = total ? Math.round((taken / total) * 100) : 0
    return { total, taken, pending, adherence }
  }, [medicines])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // DOSE ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  // markTaken — POST /api/doses/:id/taken
  const markTaken = useCallback(async (id) => {
    // Optimistic UI update first
    setMedicines((cur) =>
      cur.map((m) =>
        m.id === id ? { ...m, status: 'taken', instruction: 'Logged just now' } : m,
      ),
    )
    try {
      const res = await postDoseTaken(id)
      // Sync with authoritative server response
      if (res?.medicines) setMedicines(withClientId(res.medicines))
      // Refresh notifications to show new "Dose recorded" entry
      const notifs = await fetchNotifications()
      setNotifications(notifs || [])
      // Refresh history so History page shows the new entry immediately
      const hist = await fetchHistory(30)
      setHistory(hist || [])
    } catch (err) {
      console.error('markTaken failed:', err.message)
      // Roll back optimistic update on error
      const dash = await fetchDashboard().catch(() => null)
      if (dash?.medicines) setMedicines(withClientId(dash.medicines))
    }
  }, [])

  // markMissed — POST /api/doses/:id/missed
  const markMissed = useCallback(async (id) => {
    setMedicines((cur) =>
      cur.map((m) => (m.id === id ? { ...m, status: 'missed' } : m)),
    )
    try {
      const res = await postDoseMissed(id)
      if (res?.medicines) setMedicines(withClientId(res.medicines))
      const notifs = await fetchNotifications()
      setNotifications(notifs || [])
      const hist = await fetchHistory(30)
      setHistory(hist || [])
    } catch (err) {
      console.error('markMissed failed:', err.message)
      const dash = await fetchDashboard().catch(() => null)
      if (dash?.medicines) setMedicines(withClientId(dash.medicines))
    }
  }, [])

  // snoozeAlert — POST /api/doses/:id/snooze  (10 / 30 / 60 min)
  const snoozeAlert = useCallback(async (id, snoozedIds, minutes = 10) => {
    const next = new Set([...snoozedIds, id])
    try {
      const res = await postDoseSnooze(id, minutes)
      if (res?.medicines) setMedicines(withClientId(res.medicines))
    } catch (err) {
      console.error('snooze failed:', err.message)
    }
    return next
  }, [])

  // ── Legacy sync shim used by Dashboard's snooze handler ───────────────────
  // Dashboard calls: setSnoozedIds(snoozeAlert(id, snoozedIds))
  // Since snoozeAlert is now async we also keep the old sync path working.
  // We expose a synchronous wrapper that fires-and-forgets the API call.
  const snoozeAlertSync = useCallback((id, snoozedIds) => {
    snoozeAlert(id, snoozedIds, 10)
    return new Set([...snoozedIds, id])
  }, [snoozeAlert])

  // ── addMedicine (used only by Dashboard's legacy AddMedicineModal) ─────────
  // The full CRUD path is handled by addCatalogueItem below.
  const addMedicine = useCallback(async (medicineData) => {
    const created = await apiCreateMedicine(medicineData)
    setCatalogue((cur) => [...cur, withClientId(created)])
    const dash = await fetchDashboard()
    if (dash?.medicines) setMedicines(withClientId(dash.medicines))
    const notifs = await fetchNotifications()
    setNotifications(notifs || [])
    return withClientId(created)
  }, [])

  // ═══════════════════════════════════════════════════════════════════════════
  // CATALOGUE ACTIONS (Medicines page)
  // ═══════════════════════════════════════════════════════════════════════════

  const addCatalogueItem = useCallback(async (item) => {
    const created = await apiCreateMedicine(item)
    setCatalogue((cur) => [...cur, withClientId(created)])
    const dash = await fetchDashboard()
    if (dash?.medicines) setMedicines(withClientId(dash.medicines))
    const notifs = await fetchNotifications()
    setNotifications(notifs || [])
    return withClientId(created)
  }, [])

  const updateCatalogueItem = useCallback(async (id, updates) => {
    // Optimistic
    setCatalogue((cur) => cur.map((m) => (m._id === id || m.id === id ? { ...m, ...updates } : m)))
    setMedicines((cur) => cur.map((m) => (m.medicineId === id ? { ...m, ...updates } : m)))
    try {
      const updated = await apiUpdateMedicine(id, updates)
      setCatalogue((cur) => cur.map((m) => (m._id === id || m.id === id ? withClientId(updated) : m)))
    } catch (err) {
      console.error('updateCatalogueItem failed:', err.message)
      // Reload on error
      const meds = await fetchMedicines().catch(() => null)
      if (meds) setCatalogue(withClientId(meds))
    }
  }, [])

  const deleteCatalogueItem = useCallback(async (id) => {
    setCatalogue((cur) => cur.filter((m) => m._id !== id && m.id !== id))
    setMedicines((cur) => cur.filter((m) => m.medicineId !== id && m.id !== id))
    try {
      await apiDeleteMedicine(id)
      // Re-sync today's doses
      const dash = await fetchDashboard().catch(() => null)
      if (dash?.medicines) setMedicines(withClientId(dash.medicines))
    } catch (err) {
      console.error('deleteCatalogueItem failed:', err.message)
      const meds = await fetchMedicines().catch(() => null)
      if (meds) setCatalogue(withClientId(meds))
    }
  }, [])

  // ═══════════════════════════════════════════════════════════════════════════
  // NOTIFICATION ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  const markNotificationRead = useCallback(async (id) => {
    // Optimistic
    setNotifications((cur) => cur.map((n) => (n._id === id || n.id === id ? { ...n, read: true } : n)))
    try {
      await apiMarkNotifRead(id)
    } catch (err) {
      console.error('markNotificationRead failed:', err.message)
    }
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((cur) => cur.map((n) => ({ ...n, read: true })))
    try {
      await apiMarkAllNotifRead()
    } catch (err) {
      console.error('markAllNotificationsRead failed:', err.message)
    }
  }, [])

  // ═══════════════════════════════════════════════════════════════════════════
  // CAREGIVER ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  const inviteCaregiver = useCallback(async (data) => {
    try {
      const cg = await apiInviteCaregiver(data)
      setCaregiver(cg)
      const notifs = await fetchNotifications()
      setNotifications(notifs || [])
    } catch (err) {
      console.error('inviteCaregiver failed:', err.message)
      throw err
    }
  }, [])

  const removeCaregiver = useCallback(async () => {
    setCaregiver(FALLBACK_CAREGIVER)
    try {
      await apiRemoveCaregiver()
    } catch (err) {
      console.error('removeCaregiver failed:', err.message)
    }
  }, [])

  // ═══════════════════════════════════════════════════════════════════════════
  // PROFILE + SETTINGS ACTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  const updateProfile = useCallback(async (data) => {
    // Optimistic
    setProfile((cur) => ({ ...cur, ...data }))
    try {
      const updated = await apiSaveUser(data)
      setProfile(updated)
    } catch (err) {
      console.error('updateProfile failed:', err.message)
      // Reload from server
      const user = await fetchUser().catch(() => null)
      if (user) setProfile(user)
    }
  }, [])

  const updateSetting = useCallback(async (group, key, value) => {
    // Optimistic
    setSettings((cur) => ({
      ...cur,
      [group]: { ...cur[group], [key]: value },
    }))
    try {
      const updated = await apiSaveSettings({
        [group]: { [key]: value },
      })
      setSettings(updated)
    } catch (err) {
      console.error('updateSetting failed:', err.message)
    }
  }, [])

  // ═══════════════════════════════════════════════════════════════════════════
  // FIND HELPER (used by VoiceAssistant)
  // ═══════════════════════════════════════════════════════════════════════════

  const findMedicineByName = useCallback((name) => {
    const lower = name.toLowerCase().trim()
    return medicinesRef.current.find((m) => m.name.toLowerCase().includes(lower))
  }, [])

  // ═══════════════════════════════════════════════════════════════════════════
  // RETURN — same shape as before so NO component needs changing
  // ═══════════════════════════════════════════════════════════════════════════
  return {
    // Data
    medicines,
    history,
    notifications,
    stats,
    unreadCount,
    catalogue,
    caregiver,
    profile,
    settings,
    // Loading state
    loading,
    apiError,
    // UI intent flags
    liveSync,
    toggleLiveSync,
    addMedicineIntent,
    triggerAddMedicine,
    clearAddMedicine,
    openAssistantIntent,
    triggerAssistant,
    clearAssistant,
    // Dose actions (dashboard)
    markTaken,
    markMissed,
    addMedicine,
    snoozeAlert: snoozeAlertSync,   // sync wrapper — API fires in background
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
