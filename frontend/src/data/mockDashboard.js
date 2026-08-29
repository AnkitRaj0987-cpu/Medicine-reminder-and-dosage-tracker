// ─── User ─────────────────────────────────────────────────────────────────────
export const mockUser = {
  name: 'Ankit',
  fullName: 'Ankit Raj',
  initials: 'AR',
  role: 'Patient',
}

// ─── Today's medicines ────────────────────────────────────────────────────────
export const initialMedicines = [
  {
    id: '1',
    name: 'Metformin',
    dosage: '500 mg \u00b7 1 tablet',
    time: '8:00 AM',
    instruction: 'With breakfast',
    status: 'taken',
  },
  {
    id: '2',
    name: 'Lisinopril',
    dosage: '10 mg \u00b7 1 tablet',
    time: '8:00 AM',
    instruction: 'With water',
    status: 'taken',
  },
  {
    id: '3',
    name: 'Aspirin',
    dosage: '75 mg \u00b7 1 tablet',
    time: '2:00 PM',
    instruction: 'After meal',
    status: 'pending',
  },
  {
    id: '4',
    name: 'Amoxicillin',
    dosage: '250 mg \u00b7 1 capsule',
    time: '12:00 PM',
    instruction: 'After lunch',
    status: 'missed',
  },
  {
    id: '5',
    name: 'Atorvastatin',
    dosage: '20 mg \u00b7 1 tablet',
    time: '9:00 PM',
    instruction: 'Evening dose',
    status: 'upcoming',
  },
]

// ─── History (past 7 days) ────────────────────────────────────────────────────
// Each entry: { id, medicineName, dosage, scheduledTime, takenTime, date, status }
export const initialHistory = [
  // Today (live entries are added by the app at runtime)
  // Yesterday — 28 Aug
  {
    id: 'h-101',
    medicineName: 'Metformin',
    dosage: '500 mg \u00b7 1 tablet',
    scheduledTime: '8:00 AM',
    takenTime: '8:07 AM',
    date: _daysAgo(1),
    dateLabel: 'Yesterday',
    status: 'taken',
  },
  {
    id: 'h-102',
    medicineName: 'Lisinopril',
    dosage: '10 mg \u00b7 1 tablet',
    scheduledTime: '8:00 AM',
    takenTime: '8:07 AM',
    date: _daysAgo(1),
    dateLabel: 'Yesterday',
    status: 'taken',
  },
  {
    id: 'h-103',
    medicineName: 'Aspirin',
    dosage: '75 mg \u00b7 1 tablet',
    scheduledTime: '2:00 PM',
    takenTime: '2:15 PM',
    date: _daysAgo(1),
    dateLabel: 'Yesterday',
    status: 'taken',
  },
  {
    id: 'h-104',
    medicineName: 'Amoxicillin',
    dosage: '250 mg \u00b7 1 capsule',
    scheduledTime: '12:00 PM',
    takenTime: null,
    date: _daysAgo(1),
    dateLabel: 'Yesterday',
    status: 'missed',
  },
  {
    id: 'h-105',
    medicineName: 'Atorvastatin',
    dosage: '20 mg \u00b7 1 tablet',
    scheduledTime: '9:00 PM',
    takenTime: '9:22 PM',
    date: _daysAgo(1),
    dateLabel: 'Yesterday',
    status: 'taken',
  },
  // 2 days ago — 27 Aug
  {
    id: 'h-201',
    medicineName: 'Metformin',
    dosage: '500 mg \u00b7 1 tablet',
    scheduledTime: '8:00 AM',
    takenTime: '8:03 AM',
    date: _daysAgo(2),
    dateLabel: _dayLabel(2),
    status: 'taken',
  },
  {
    id: 'h-202',
    medicineName: 'Lisinopril',
    dosage: '10 mg \u00b7 1 tablet',
    scheduledTime: '8:00 AM',
    takenTime: null,
    date: _daysAgo(2),
    dateLabel: _dayLabel(2),
    status: 'missed',
  },
  {
    id: 'h-203',
    medicineName: 'Aspirin',
    dosage: '75 mg \u00b7 1 tablet',
    scheduledTime: '2:00 PM',
    takenTime: '2:40 PM',
    date: _daysAgo(2),
    dateLabel: _dayLabel(2),
    status: 'taken',
  },
  {
    id: 'h-204',
    medicineName: 'Amoxicillin',
    dosage: '250 mg \u00b7 1 capsule',
    scheduledTime: '12:00 PM',
    takenTime: '1:05 PM',
    date: _daysAgo(2),
    dateLabel: _dayLabel(2),
    status: 'taken',
  },
  {
    id: 'h-205',
    medicineName: 'Atorvastatin',
    dosage: '20 mg \u00b7 1 tablet',
    scheduledTime: '9:00 PM',
    takenTime: '9:00 PM',
    date: _daysAgo(2),
    dateLabel: _dayLabel(2),
    status: 'taken',
  },
  // 3 days ago — 26 Aug
  {
    id: 'h-301',
    medicineName: 'Metformin',
    dosage: '500 mg \u00b7 1 tablet',
    scheduledTime: '8:00 AM',
    takenTime: '8:01 AM',
    date: _daysAgo(3),
    dateLabel: _dayLabel(3),
    status: 'taken',
  },
  {
    id: 'h-302',
    medicineName: 'Aspirin',
    dosage: '75 mg \u00b7 1 tablet',
    scheduledTime: '2:00 PM',
    takenTime: null,
    date: _daysAgo(3),
    dateLabel: _dayLabel(3),
    status: 'skipped',
  },
  {
    id: 'h-303',
    medicineName: 'Atorvastatin',
    dosage: '20 mg \u00b7 1 tablet',
    scheduledTime: '9:00 PM',
    takenTime: '9:10 PM',
    date: _daysAgo(3),
    dateLabel: _dayLabel(3),
    status: 'taken',
  },
]

// ─── Notifications ────────────────────────────────────────────────────────────
// Each: { id, type: 'missed'|'taken'|'upcoming'|'info', title, body, time, read }
export const initialNotifications = [
  {
    id: 'n-1',
    type: 'missed',
    title: 'Missed medication',
    body: 'Amoxicillin 250\u202Fmg was scheduled for 12:00 PM.',
    time: '12:30 PM',
    read: false,
  },
  {
    id: 'n-2',
    type: 'upcoming',
    title: 'Upcoming dose',
    body: 'Aspirin 75\u202Fmg is due at 2:00 PM. Prepare your dose.',
    time: '1:45 PM',
    read: false,
  },
  {
    id: 'n-3',
    type: 'taken',
    title: 'Dose recorded',
    body: 'Metformin 500\u202Fmg was marked as taken at 8:07 AM.',
    time: '8:07 AM',
    read: true,
  },
  {
    id: 'n-4',
    type: 'taken',
    title: 'Dose recorded',
    body: 'Lisinopril 10\u202Fmg was marked as taken at 8:07 AM.',
    time: '8:07 AM',
    read: true,
  },
  {
    id: 'n-5',
    type: 'info',
    title: 'Weekly summary',
    body: 'You were on time for 86% of your doses this week. Keep it up!',
    time: 'Yesterday',
    read: true,
  },
]

// ─── Weekly adherence (for progress panel + history) ──────────────────────────
export const mockWeeklyStats = {
  percentage: 86,
  takenCount: 30,
  totalCount: 35,
  streak: 3,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function _daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().split('T')[0]
}

function _dayLabel(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })
}

// ─── Medicine catalogue (full management list) ────────────────────────────────
// This is the source of truth for the Medicines page.
// id, name, dosage, dosageAmount, dosageUnit, dosageForm, time, frequency,
// instruction, status ('active'|'paused'|'stopped')
export const initialCatalogue = [
  {
    id: 'c-1',
    name: 'Metformin',
    dosageAmount: '500',
    dosageUnit: 'mg',
    dosageForm: 'tablet',
    dosage: '500 mg \u00b7 1 tablet',
    time: '8:00 AM',
    frequency: 'once-daily',
    instruction: 'With breakfast',
    status: 'active',
  },
  {
    id: 'c-2',
    name: 'Lisinopril',
    dosageAmount: '10',
    dosageUnit: 'mg',
    dosageForm: 'tablet',
    dosage: '10 mg \u00b7 1 tablet',
    time: '8:00 AM',
    frequency: 'once-daily',
    instruction: 'With or without food',
    status: 'active',
  },
  {
    id: 'c-3',
    name: 'Aspirin',
    dosageAmount: '75',
    dosageUnit: 'mg',
    dosageForm: 'tablet',
    dosage: '75 mg \u00b7 1 tablet',
    time: '2:00 PM',
    frequency: 'once-daily',
    instruction: 'After lunch',
    status: 'active',
  },
  {
    id: 'c-4',
    name: 'Amoxicillin',
    dosageAmount: '250',
    dosageUnit: 'mg',
    dosageForm: 'capsule',
    dosage: '250 mg \u00b7 1 capsule',
    time: '12:00 PM',
    frequency: 'three-daily',
    instruction: 'With food',
    status: 'active',
  },
  {
    id: 'c-5',
    name: 'Atorvastatin',
    dosageAmount: '20',
    dosageUnit: 'mg',
    dosageForm: 'tablet',
    dosage: '20 mg \u00b7 1 tablet',
    time: '9:00 PM',
    frequency: 'once-daily',
    instruction: 'At bedtime',
    status: 'active',
  },
]

// ─── Caregiver state ──────────────────────────────────────────────────────────
// status: 'none' | 'invited' | 'connected'
export const initialCaregiver = {
  status: 'none',       // 'none' | 'invited' | 'connected'
  name: '',
  email: '',
  relationship: '',
  invitedAt: null,
}

// ─── User profile + settings ──────────────────────────────────────────────────
export const initialProfile = {
  fullName: 'Ankit Raj',
  email: 'ankit@example.com',
  role: 'Patient',
}

export const initialSettings = {
  reminders: {
    medicationReminders: true,
    missedDoseReminders: true,
    upcomingDoseReminders: true,
  },
  notifications: {
    inAppNotifications: true,
    doseTakenConfirmations: true,
    caregiverUpdates: true,
  },
}

export const FREQ_LABELS = {
  'once-daily':  'Once daily',
  'twice-daily': 'Twice daily',
  'three-daily': 'Three times a day',
  'every-8h':    'Every 8 hours',
  'every-12h':   'Every 12 hours',
  'as-needed':   'As needed',
  'weekly':      'Weekly',
}
