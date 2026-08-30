// seed.js — run once with: npm run seed
// Creates one demo patient + 6 medicines + 8 days of dose history
require('dotenv').config()
const mongoose = require('mongoose')
const bcryptjs = require('bcryptjs')
const connectDB = require('./config/db')

const User         = require('./models/User')
const Medicine     = require('./models/Medicine')
const Dose         = require('./models/Dose')
const History      = require('./models/History')
const Notification = require('./models/Notification')
const Caregiver    = require('./models/Caregiver')
const Settings     = require('./models/Settings')

// ─── helpers ────────────────────────────────────────────────────────────────
const { localDateISO, daysAgoISO } = require('./utils/dateUtils')

function dateISO(daysAgo) { return daysAgoISO(daysAgo) }

function dateLabel(daysAgo) {
  if (daysAgo === 0) return 'Today'
  if (daysAgo === 1) return 'Yesterday'
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })
}

function fmtTime(date) {
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
}

// ─── medicine definitions ────────────────────────────────────────────────────
const MED_DEFS = [
  { name: 'Metformin',    dosageAmount: '500', dosageUnit: 'mg',  dosageForm: 'tablet',  time: '8:00 AM',  frequency: 'once-daily',  instruction: 'With breakfast',       quantity: 24 },
  { name: 'Lisinopril',   dosageAmount: '10',  dosageUnit: 'mg',  dosageForm: 'tablet',  time: '8:00 AM',  frequency: 'once-daily',  instruction: 'With water',           quantity: 19 },
  { name: 'Aspirin',      dosageAmount: '75',  dosageUnit: 'mg',  dosageForm: 'tablet',  time: '2:00 PM',  frequency: 'once-daily',  instruction: 'After meal',           quantity: 9  },
  { name: 'Amoxicillin',  dosageAmount: '250', dosageUnit: 'mg',  dosageForm: 'capsule', time: '12:00 PM', frequency: 'three-daily', instruction: 'With food',            quantity: 4  },
  { name: 'Atorvastatin', dosageAmount: '20',  dosageUnit: 'mg',  dosageForm: 'tablet',  time: '9:00 PM',  frequency: 'once-daily',  instruction: 'At bedtime',           quantity: 27 },
  { name: 'Vitamin D3',   dosageAmount: '1000',dosageUnit: 'IU',  dosageForm: 'tablet',  time: '10:00 AM', frequency: 'once-daily',  instruction: 'With breakfast',       quantity: 18 },
]

// Per-medicine, per-day statuses for days 1..7 ago (index 0 = 1 day ago)
// 't'=taken, 'm'=missed, 's'=skipped
const HISTORY_MATRIX = {
  //              day1   day2   day3   day4   day5   day6   day7
  Metformin:    ['t',   't',   't',   't',   't',   't',   't'  ],
  Lisinopril:   ['t',   'm',   't',   't',   't',   'm',   't'  ],
  Aspirin:      ['t',   't',   's',   't',   't',   't',   't'  ],
  Amoxicillin:  ['m',   't',   't',   'm',   't',   't',   'm'  ],
  Atorvastatin: ['t',   't',   't',   't',   'm',   't',   't'  ],
  'Vitamin D3': ['t',   't',   't',   't',   't',   't',   't'  ],
}

// Realistic "taken at" offsets in minutes after scheduled time
const TAKEN_OFFSETS = {
  'Metformin':    [7,  3,  1,  5,  9,  4,  6],
  'Lisinopril':   [7,  0, 12,  3,  8,  0, 10],
  'Aspirin':      [15, 40,  0, 20,  5, 30, 12],
  'Amoxicillin':  [0,  65,  0,  0, 10, 22,  0],
  'Atorvastatin': [22,  0,  10, 15,  0,  8, 25],
  'Vitamin D3':   [5,  8,   2,  4, 11,  3,  7],
}

function scheduledDateTime(isoDate, timeStr) {
  const m = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!m) throw new Error(`Bad time: ${timeStr}`)
  let h = parseInt(m[1], 10)
  const min = parseInt(m[2], 10)
  if (m[3].toUpperCase() === 'PM' && h !== 12) h += 12
  if (m[3].toUpperCase() === 'AM' && h === 12) h = 0
  // Parse YYYY-MM-DD as LOCAL date (not UTC)
  const [yr, mo, dy] = isoDate.split('-').map(Number)
  const d = new Date(yr, mo - 1, dy, h, min, 0, 0)
  return d
}

async function seed() {
  await connectDB()

  // ── Wipe existing demo data ──────────────────────────────────────────────
  console.log('Clearing existing data…')
  await Promise.all([
    User.deleteMany({}),
    Medicine.deleteMany({}),
    Dose.deleteMany({}),
    History.deleteMany({}),
    Notification.deleteMany({}),
    Caregiver.deleteMany({}),
    Settings.deleteMany({}),
  ])

  // ── Create demo user ─────────────────────────────────────────────────────
  console.log('Creating demo user…')
  const demoPassword = 'demo@123secure'  // Demo password for testing
  const passwordHash = await bcryptjs.hash(demoPassword, 12)  // bcrypt cost factor: 12
  const user = await User.create({
    fullName: 'Ankit Raj',
    email:    'ankit@example.com',
    password_hash: passwordHash,  // Never store plaintext
    role:     'Patient',
  })
  console.log(`Demo user created. Email: ankit@example.com, Password: ${demoPassword}`)

  // ── Caregiver (not connected by default) ─────────────────────────────────
  await Caregiver.create({ userId: user._id, status: 'none' })

  // ── Settings ─────────────────────────────────────────────────────────────
  await Settings.create({ userId: user._id })

  // ── Create medicines ──────────────────────────────────────────────────────
  console.log('Creating medicines…')
  const medicines = await Medicine.insertMany(
    MED_DEFS.map((m) => ({
      ...m,
      userId: user._id,
      dosage: `${m.dosageAmount} ${m.dosageUnit} · 1 ${m.dosageForm}`,
      status: 'active',
      active: true,
    })),
  )

  // Build name → medicine map
  const medMap = {}
  for (const med of medicines) medMap[med.name] = med

  // ── Today's doses — status based on current time ──────────────────────────
  console.log('Creating today\'s doses…')
  const todayISO   = dateISO(0)
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes()

  function timeToMinutes(t) {
    const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i)
    if (!m) return 0
    let h = parseInt(m[1], 10)
    const min = parseInt(m[2], 10)
    if (m[3].toUpperCase() === 'PM' && h !== 12) h += 12
    if (m[3].toUpperCase() === 'AM' && h === 12) h = 0
    return h * 60 + min
  }

  const todayDoses = []
  for (const med of medicines) {
    const medMins = timeToMinutes(med.time)
    let status = 'UPCOMING'
    if (nowMinutes >= medMins + 60) status = 'DUE'   // overdue → treat as DUE (pending)
    if (nowMinutes >= medMins - 15 && nowMinutes < medMins + 60) status = 'DUE'

    const dose = await Dose.create({
      medicineId:    med._id,
      userId:        user._id,
      scheduledTime: med.time,
      scheduledDate: todayISO,
      status,
    })
    todayDoses.push(dose)
  }

  // ── Past 7 days of history ────────────────────────────────────────────────
  console.log('Creating 7-day history…')
  for (let day = 1; day <= 7; day++) {
    const isoDate = dateISO(day)
    const label   = dateLabel(day)

    for (const med of medicines) {
      const statusChar = (HISTORY_MATRIX[med.name] || [])[day - 1] || 't'
      const histStatus = statusChar === 't' ? 'taken' : statusChar === 'm' ? 'missed' : 'skipped'

      // Create the Dose record
      const dose = await Dose.create({
        medicineId:    med._id,
        userId:        user._id,
        scheduledTime: med.time,
        scheduledDate: isoDate,
        status:        statusChar === 't' ? 'TAKEN' : statusChar === 'm' ? 'MISSED' : 'MISSED',
        takenAt:       histStatus === 'taken'
          ? (() => {
              const base = scheduledDateTime(isoDate, med.time)
              const offsetIdx = day - 1
              const offsets = TAKEN_OFFSETS[med.name] || []
              base.setMinutes(base.getMinutes() + (offsets[offsetIdx] || 5))
              return base
            })()
          : null,
      })

      // Create the History record
      let takenTimeStr = null
      if (histStatus === 'taken' && dose.takenAt) {
        takenTimeStr = fmtTime(dose.takenAt)
      }

      await History.create({
        userId:        user._id,
        medicineId:    med._id,
        doseId:        dose._id,
        medicineName:  med.name,
        dosage:        med.dosage,
        scheduledTime: med.time,
        takenTime:     takenTimeStr,
        date:          isoDate,
        dateLabel:     label,
        status:        histStatus,
      })
    }
  }

  // ── Seed notifications ────────────────────────────────────────────────────
  console.log('Creating notifications…')
  const notifData = [
    {
      type: 'missed',
      title: 'Missed medication',
      body:  'Amoxicillin 250 mg was scheduled for 12:00 PM.',
      time:  '12:30 PM',
      read:  false,
    },
    {
      type: 'upcoming',
      title: 'Upcoming dose',
      body:  'Aspirin 75 mg is due at 2:00 PM. Prepare your dose.',
      time:  '1:45 PM',
      read:  false,
    },
    {
      type: 'taken',
      title: 'Dose recorded',
      body:  'Metformin 500 mg was marked as taken at 8:07 AM.',
      time:  '8:07 AM',
      read:  true,
    },
    {
      type: 'taken',
      title: 'Dose recorded',
      body:  'Lisinopril 10 mg was marked as taken at 8:07 AM.',
      time:  '8:07 AM',
      read:  true,
    },
    {
      type: 'info',
      title: 'Weekly summary',
      body:  'You were on time for 86% of your doses this week. Keep it up!',
      time:  'Yesterday',
      read:  true,
    },
    {
      type: 'low_inventory',
      title: 'Low stock alert',
      body:  'Aspirin 75 mg has only 9 days of supply remaining.',
      time:  'Today',
      read:  false,
    },
    {
      type: 'low_inventory',
      title: 'Low stock alert',
      body:  'Amoxicillin 250 mg has only 4 days of supply remaining.',
      time:  'Today',
      read:  false,
    },
  ]
  await Notification.insertMany(notifData.map((n) => ({ ...n, userId: user._id })))

  // ── Done ──────────────────────────────────────────────────────────────────
  const doseCount    = await Dose.countDocuments()
  const histCount    = await History.countDocuments()
  const notifCount   = await Notification.countDocuments()
  console.log(`\n✓ Seed complete:`)
  console.log(`  User:          ${user.fullName} (${user.email})`)
  console.log(`  Medicines:     ${medicines.length}`)
  console.log(`  Doses (total): ${doseCount}`)
  console.log(`  History:       ${histCount}`)
  console.log(`  Notifications: ${notifCount}`)
  console.log(`\n  Demo user ID:  ${user._id}\n`)

  await mongoose.disconnect()
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
