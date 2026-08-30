/**
 * api.js — central axios instance for the Medora frontend.
 * Requests go through the Vite /api proxy (see vite.config.js).
 */
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
  withCredentials: true,
})

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error?.response?.status
    const path = window.location.pathname
    const onAuthPage = path === '/login' || path === '/register'
    if (status === 401 && !onAuthPage) {
      window.location.assign('/login')
    }
    const msg =
      error?.response?.data?.error ||
      error?.message ||
      'Network error — is the backend running?'
    return Promise.reject(new Error(msg))
  },
)

export function withClientId(doc) {
  if (!doc) return doc
  if (Array.isArray(doc)) return doc.map(withClientId)
  const id = doc.id || (doc._id ? String(doc._id) : undefined)
  return { ...doc, id }
}

export function toMedicineWritePayload(data = {}) {
  let amount = data.dosageAmount
  let unit = data.dosageUnit
  let form = data.dosageForm
  if ((amount === undefined || amount === '') && data.dosage) {
    const parsed = String(data.dosage).match(/^([\d.]+)\s+(\S+)/)
    if (parsed) {
      amount = parsed[1]
      unit = unit || parsed[2]
    }
  }
  const status = ['active', 'paused', 'stopped'].includes(data.status)
    ? data.status
    : 'active'
  return {
    name: data.name,
    dosageAmount: amount,
    dosageUnit: unit || 'mg',
    dosageForm: form || 'tablet',
    frequency: data.frequency || 'once-daily',
    time: data.time,
    instruction: data.instruction || '',
    status,
  }
}

export const login    = (data) => api.post('/auth/login', data)
export const register = (data) => api.post('/auth/register', data)
export const logout   = () => api.post('/auth/logout')

export const fetchUser         = ()       => api.get('/user')
export const saveUser          = (data)   => api.put('/user', data)
export const savePhone         = (phoneNumber) => api.put('/user', { phoneNumber })

export const fetchDashboard    = ()       => api.get('/dashboard')

export const fetchMedicines    = ()       => api.get('/medicines')
export const createMedicine    = (data)   => api.post('/medicines', toMedicineWritePayload(data))
export const updateMedicine    = (id, data) => {
  const payload = { ...data }
  delete payload.id
  delete payload._id
  delete payload.userId
  delete payload.ownerId
  return api.put(`/medicines/${id}`, payload)
}
export const deleteMedicine    = (id)     => api.delete(`/medicines/${id}`)
export const seedDemoMedicines = ()       => api.post('/medicines/seed-demo')

export const fetchTodayDoses   = ()       => api.get('/doses/today')
export const postDoseTaken     = (id)     => api.post(`/doses/${id}/taken`)
export const postDoseSnooze    = (id, minutes) => api.post(`/doses/${id}/snooze`, { minutes })
export const postDoseMissed    = (id)     => api.post(`/doses/${id}/missed`)

export const fetchHistory      = (days = 30) => api.get(`/history?days=${days}`)

export const fetchAdherence7d  = ()       => api.get('/adherence/7d')
export const fetchAdherence30d = ()       => api.get('/adherence/30d')

export const fetchNotifications    = ()   => api.get('/notifications')
export const markNotificationRead  = (id) => api.post(`/notifications/${id}/read`)
export const markAllNotificationsRead = () => api.post('/notifications/read-all')

export const fetchCaregiver    = ()       => api.get('/caregiver')
export const inviteCaregiver   = (data)   => api.post('/caregiver/invite', data)
export const removeCaregiver   = ()       => api.delete('/caregiver')

export const fetchSettings     = ()       => api.get('/settings')
export const saveSettings      = (data)   => api.put('/settings', data)

export const testSmsReminder   = ()       => api.post('/notifications/test')

export default api
