const mongoose     = require('mongoose')
const Dose         = require('../models/Dose')
const Medicine     = require('../models/Medicine')
const History      = require('../models/History')
const Notification = require('../models/Notification')
const { localDateISO } = require('../utils/dateUtils')

function isValidObjectId(id) {
  return !!id && mongoose.Types.ObjectId.isValid(id)
}

function todayISO()   { return localDateISO() }

function nowTimeStr() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

function dateLabel(iso) {
  const today     = todayISO()
  const yesterday = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().split('T')[0] })()
  if (iso === today)     return 'Today'
  if (iso === yesterday) return 'Yesterday'
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })
}

// ── Helper: build the frontend-shaped medicine list from today's doses ────────
async function buildTodayMedicines(userId) {
  const isoDate = todayISO()
  const doses   = await Dose.find({ userId, scheduledDate: isoDate })
    .populate('medicineId')
    .lean()

  return doses
    .filter((d) => d.medicineId) // guard deleted medicines
    .map((d) => {
      const med    = d.medicineId
      const status = doseStatusToFrontend(d.status)
      return {
        id:          d._id.toString(),
        medicineId:  med._id.toString(),
        name:        med.name,
        dosage:      med.dosage,
        time:        med.time,
        instruction: d.status === 'TAKEN' ? 'Logged just now' : med.instruction,
        status,
        takenAt:     d.takenAt || null,
        snoozedUntil:d.snoozedUntil || null,
      }
    })
    .sort((a, b) => timeToMins(a.time) - timeToMins(b.time))
}

function doseStatusToFrontend(status) {
  switch (status) {
    case 'TAKEN':    return 'taken'
    case 'MISSED':   return 'missed'
    case 'SNOOZED':  return 'pending'
    case 'DUE':      return 'pending'
    case 'UPCOMING': return 'upcoming'
    default:         return 'upcoming'
  }
}

function timeToMins(t = '') {
  const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!m) return 0
  let h = parseInt(m[1], 10)
  const min = parseInt(m[2], 10)
  if (m[3].toUpperCase() === 'PM' && h !== 12) h += 12
  if (m[3].toUpperCase() === 'AM' && h === 12) h = 0
  return h * 60 + min
}

// GET /api/doses/today
async function getTodayDoses(req, res, next) {
  try {
    const medicines = await buildTodayMedicines(req.userId)
    res.json(medicines)
  } catch (err) { next(err) }
}

// POST /api/doses/:id/taken
async function markTaken(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid dose id' })
    }

    const dose = await Dose.findOne({ _id: id, userId: req.userId })
      .populate('medicineId')
    if (!dose) return res.status(404).json({ error: 'Dose not found' })
    if (dose.status === 'TAKEN') return res.status(400).json({ error: 'Already taken' })

    const now     = new Date()
    dose.status   = 'TAKEN'
    dose.takenAt  = now
    await dose.save()

    const med      = dose.medicineId
    const timeStr  = nowTimeStr()
    const isoDate  = dose.scheduledDate

    // Upsert history entry
    await History.findOneAndUpdate(
      { doseId: dose._id },
      {
        userId:        req.userId,
        medicineId:    med._id,
        doseId:        dose._id,
        medicineName:  med.name,
        dosage:        med.dosage,
        scheduledTime: med.time,
        takenTime:     timeStr,
        date:          isoDate,
        dateLabel:     dateLabel(isoDate),
        status:        'taken',
      },
      { upsert: true, new: true },
    )

    // Notification
    await Notification.create({
      userId: req.userId,
      type:   'taken',
      title:  'Dose recorded',
      body:   `${med.name} ${med.dosage.split('·')[0].trim()} was marked as taken at ${timeStr}.`,
      time:   timeStr,
      read:   false,
    })

    // Return updated today list
    const medicines = await buildTodayMedicines(req.userId)
    res.json({ dose, medicines })
  } catch (err) { next(err) }
}

// POST /api/doses/:id/snooze
async function snoozeDose(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid dose id' })
    }

    const { minutes = 10 } = req.body
    const mins = Number(minutes)
    if (![10, 30, 60].includes(mins)) {
      return res.status(400).json({ error: 'minutes must be 10, 30, or 60' })
    }

    const dose = await Dose.findOne({ _id: id, userId: req.userId })
    if (!dose) return res.status(404).json({ error: 'Dose not found' })

    const until       = new Date(Date.now() + mins * 60 * 1000)
    dose.status       = 'SNOOZED'
    dose.snoozedUntil = until
    await dose.save()

    const medicines = await buildTodayMedicines(req.userId)
    res.json({ dose, medicines, snoozedUntil: until })
  } catch (err) { next(err) }
}

// POST /api/doses/:id/missed
async function markMissed(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid dose id' })
    }

    const dose = await Dose.findOne({ _id: id, userId: req.userId })
      .populate('medicineId')
    if (!dose) return res.status(404).json({ error: 'Dose not found' })
    if (dose.status === 'TAKEN') return res.status(400).json({ error: 'Already taken' })

    dose.status = 'MISSED'
    await dose.save()

    const med     = dose.medicineId
    const isoDate = dose.scheduledDate

    // Upsert history
    await History.findOneAndUpdate(
      { doseId: dose._id },
      {
        userId:        req.userId,
        medicineId:    med._id,
        doseId:        dose._id,
        medicineName:  med.name,
        dosage:        med.dosage,
        scheduledTime: med.time,
        takenTime:     null,
        date:          isoDate,
        dateLabel:     dateLabel(isoDate),
        status:        'missed',
      },
      { upsert: true, new: true },
    )

    // Notification
    await Notification.create({
      userId: req.userId,
      type:   'missed',
      title:  'Missed medication',
      body:   `${med.name} ${med.dosage.split('·')[0].trim()} was scheduled for ${med.time}.`,
      time:   nowTimeStr(),
      read:   false,
    })

    const medicines = await buildTodayMedicines(req.userId)
    res.json({ dose, medicines })
  } catch (err) { next(err) }
}

module.exports = { getTodayDoses, markTaken, snoozeDose, markMissed, buildTodayMedicines }
