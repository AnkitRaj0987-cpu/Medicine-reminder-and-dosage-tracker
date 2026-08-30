const mongoose     = require('mongoose')
const Medicine     = require('../models/Medicine')
const Dose         = require('../models/Dose')
const History      = require('../models/History')
const Notification = require('../models/Notification')
const { localDateISO } = require('../utils/dateUtils')

function isValidObjectId(id) {
  return !!id && mongoose.Types.ObjectId.isValid(id)
}

function sanitizePayload(body = {}) {
  const payload = { ...body }
  delete payload.userId
  delete payload.ownerId
  delete payload.id
  delete payload._id
  return payload
}

function todayISO() { return localDateISO() }

function nowTime() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

// GET /api/medicines
async function getMedicines(req, res, next) {
  try {
    const medicines = await Medicine.find({ userId: req.userId })
      .sort({ createdAt: 1 })
      .lean()
    res.json(medicines)
  } catch (err) { next(err) }
}

// POST /api/medicines
async function createMedicine(req, res, next) {
  try {
    const payload = sanitizePayload(req.body)
    const {
      name, dosage: dosageDisplay, frequency, time, instruction, quantity,
    } = payload
    let { dosageAmount, dosageUnit, dosageForm, status } = payload

    if ((dosageAmount === undefined || dosageAmount === null || String(dosageAmount).trim() === '') && dosageDisplay) {
      const parsed = String(dosageDisplay).match(/^([\d.]+)\s+(\S+)/)
      if (parsed) {
        dosageAmount = parsed[1]
        dosageUnit = dosageUnit || parsed[2]
      }
    }
    if (status && !['active', 'paused', 'stopped'].includes(status)) {
      status = 'active'
    }

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'name is required' })
    }
    if (dosageAmount === undefined || dosageAmount === null || String(dosageAmount).trim() === '') {
      return res.status(400).json({ error: 'dosageAmount is required' })
    }
    if (!time || !String(time).trim()) {
      return res.status(400).json({ error: 'time is required' })
    }

    const dosage = `${dosageAmount} ${dosageUnit || 'mg'} · 1 ${dosageForm || 'tablet'}`

    const med = await Medicine.create({
      userId: req.userId,
      name:         String(name).trim(),
      dosageAmount: String(dosageAmount),
      dosageUnit:   dosageUnit  || 'mg',
      dosageForm:   dosageForm  || 'tablet',
      dosage,
      frequency:    frequency   || 'once-daily',
      time:         String(time).trim(),
      instruction:  instruction || '',
      quantity:     quantity    ?? 30,
      status:       status      || 'active',
      active:       true,
    })

    // Create a dose for today
    await Dose.create({
      medicineId:    med._id,
      userId:        req.userId,
      scheduledTime: med.time,
      scheduledDate: todayISO(),
      status:        'UPCOMING',
    })

    // Push an info notification
    await Notification.create({
      userId: req.userId,
      type:   'info',
      title:  'Medicine added',
      body:   `${med.name} has been added to your schedule.`,
      time:   nowTime(),
      read:   false,
    })

    res.status(201).json(med)
  } catch (err) { next(err) }
}

// PUT /api/medicines/:id
async function updateMedicine(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid medicine id' })
    }

    const payload = sanitizePayload(req.body)
    const allowed = [
      'name', 'dosageAmount', 'dosageUnit', 'dosageForm',
      'dosage', 'frequency', 'time', 'instruction', 'quantity', 'status', 'active',
    ]
    const updates = {}
    for (const key of allowed) {
      if (payload[key] !== undefined) updates[key] = payload[key]
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid fields provided' })
    }

    const current = await Medicine.findOne({ _id: id, userId: req.userId })
    if (!current) return res.status(404).json({ error: 'Medicine not found' })

    // Rebuild dosage string if components changed
    if (updates.dosageAmount || updates.dosageUnit || updates.dosageForm) {
      updates.dosage = `${updates.dosageAmount || current.dosageAmount} ${updates.dosageUnit || current.dosageUnit} · 1 ${updates.dosageForm || current.dosageForm}`
    }

    if (updates.name !== undefined && !String(updates.name).trim()) {
      return res.status(400).json({ error: 'name cannot be empty' })
    }
    if (updates.time !== undefined && !String(updates.time).trim()) {
      return res.status(400).json({ error: 'time cannot be empty' })
    }

    const med = await Medicine.findOneAndUpdate(
      { _id: id, userId: req.userId },
      updates,
      { new: true, runValidators: true },
    ).lean()

    if (!med) return res.status(404).json({ error: 'Medicine not found' })
    res.json(med)
  } catch (err) { next(err) }
}

// DELETE /api/medicines/:id
async function deleteMedicine(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid medicine id' })
    }

    const med = await Medicine.findOneAndDelete({ _id: id, userId: req.userId })
    if (!med) return res.status(404).json({ error: 'Medicine not found' })

    // Remove today's pending dose for this medicine
    await Dose.deleteMany({
      medicineId:    med._id,
      userId:        req.userId,
      scheduledDate: todayISO(),
      status:        { $in: ['UPCOMING', 'DUE'] },
    })

    res.json({ success: true, id })
  } catch (err) { next(err) }
}

// POST /api/medicines/seed-demo
// Safe: inserts fictional demo medicines ONLY when the user has 0 medicines.
// Never wipes, never overwrites, never uses real patient data.
async function seedDemoMedicines(req, res, next) {
  try {
    const existing = await Medicine.countDocuments({ userId: req.userId })
    if (existing > 0) {
      return res.json({ seeded: false, reason: 'User already has medicines', count: existing })
    }

    const DEMO_MEDS = [
      { name: 'Metformin',    dosageAmount: '500',  dosageUnit: 'mg', dosageForm: 'tablet',  time: '8:00 AM',  frequency: 'once-daily',  instruction: 'With breakfast', quantity: 24 },
      { name: 'Lisinopril',   dosageAmount: '10',   dosageUnit: 'mg', dosageForm: 'tablet',  time: '8:00 AM',  frequency: 'once-daily',  instruction: 'With water',     quantity: 19 },
      { name: 'Aspirin',      dosageAmount: '75',   dosageUnit: 'mg', dosageForm: 'tablet',  time: '2:00 PM',  frequency: 'once-daily',  instruction: 'After meal',     quantity: 9  },
      { name: 'Atorvastatin', dosageAmount: '20',   dosageUnit: 'mg', dosageForm: 'tablet',  time: '9:00 PM',  frequency: 'once-daily',  instruction: 'At bedtime',     quantity: 27 },
      { name: 'Vitamin D3',   dosageAmount: '1000', dosageUnit: 'IU', dosageForm: 'tablet',  time: '10:00 AM', frequency: 'once-daily',  instruction: 'With breakfast', quantity: 18 },
    ]

    const todayISO = localDateISO()
    const nowMins  = new Date().getHours() * 60 + new Date().getMinutes()

    function timeToMins(t) {
      const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i)
      if (!m) return 0
      let h = parseInt(m[1], 10)
      if (m[3].toUpperCase() === 'PM' && h !== 12) h += 12
      if (m[3].toUpperCase() === 'AM' && h === 12) h = 0
      return h * 60 + parseInt(m[2], 10)
    }

    const created = []
    for (const def of DEMO_MEDS) {
      const dosage = `${def.dosageAmount} ${def.dosageUnit} · 1 ${def.dosageForm}`
      const med = await Medicine.create({
        userId:       req.userId,
        name:         def.name,
        dosageAmount: def.dosageAmount,
        dosageUnit:   def.dosageUnit,
        dosageForm:   def.dosageForm,
        dosage,
        time:         def.time,
        frequency:    def.frequency,
        instruction:  def.instruction,
        quantity:     def.quantity,
        status:       'active',
        active:       true,
      })

      // Create today's dose (UPCOMING if not yet due, DUE if overdue)
      const medMins   = timeToMins(def.time)
      const doseStatus = nowMins >= medMins - 15 ? 'DUE' : 'UPCOMING'
      await Dose.create({
        medicineId:    med._id,
        userId:        req.userId,
        scheduledTime: med.time,
        scheduledDate: todayISO,
        status:        doseStatus,
      })

      created.push(med)
    }

    // Single info notification for the seeded data
    await Notification.create({
      userId: req.userId,
      type:   'info',
      title:  'Demo medicines loaded',
      body:   `${created.length} sample medicines have been added to your schedule.`,
      time:   nowTime(),
      read:   false,
    })

    res.status(201).json({ seeded: true, count: created.length, medicines: created })
  } catch (err) { next(err) }
}

module.exports = { getMedicines, createMedicine, updateMedicine, deleteMedicine, seedDemoMedicines }
