const Caregiver    = require('../models/Caregiver')
const Notification = require('../models/Notification')
const Dose         = require('../models/Dose')
const History      = require('../models/History')
const { localDateISO } = require('../utils/dateUtils')

function todayISO() { return localDateISO() }

function nowTimeStr() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

// GET /api/caregiver
async function getCaregiver(req, res, next) {
  try {
    let cg = await Caregiver.findOne({ userId: req.userId }).lean()
    if (!cg) {
      cg = await Caregiver.create({ userId: req.userId, status: 'none' })
      cg = cg.toObject()
    }

    // Today's stats for the shared progress block
    const todayDoses = await Dose.find({ userId: req.userId, scheduledDate: todayISO() }).lean()
    const total   = todayDoses.length
    const taken   = todayDoses.filter((d) => d.status === 'TAKEN').length
    const pending = todayDoses.filter((d) => d.status === 'DUE' || d.status === 'SNOOZED').length
    const missed  = todayDoses.filter((d) => d.status === 'MISSED').length
    const adh     = total ? Math.round((taken / total) * 100) : 0

    // Recent activity (last 5 history entries)
    const recent = await History.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()

    res.json({
      caregiver: cg,
      stats: { total, taken, pending, missed, adherence: adh },
      recentActivity: recent,
    })
  } catch (err) { next(err) }
}

// POST /api/caregiver/invite
async function inviteCaregiver(req, res, next) {
  try {
    const { name, email, relationship } = req.body
    if (!name || !email) return res.status(400).json({ error: 'name and email are required' })

    const cg = await Caregiver.findOneAndUpdate(
      { userId: req.userId },
      {
        status:       'invited',
        name:         name.trim(),
        email:        email.trim().toLowerCase(),
        relationship: relationship || '',
        invitedAt:    new Date(),
      },
      { upsert: true, new: true },
    ).lean()

    await Notification.create({
      userId: req.userId,
      type:   'info',
      title:  'Caregiver invited',
      body:   `An invitation has been sent to ${name} (${email}).`,
      time:   nowTimeStr(),
      read:   false,
    })

    res.json(cg)
  } catch (err) { next(err) }
}

// DELETE /api/caregiver
async function removeCaregiver(req, res, next) {
  try {
    await Caregiver.findOneAndUpdate(
      { userId: req.userId },
      { status: 'none', name: '', email: '', relationship: '', invitedAt: null },
    )
    res.json({ success: true })
  } catch (err) { next(err) }
}

module.exports = { getCaregiver, inviteCaregiver, removeCaregiver }
