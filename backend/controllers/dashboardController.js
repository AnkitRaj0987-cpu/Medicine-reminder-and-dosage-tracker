const Dose         = require('../models/Dose')
const History      = require('../models/History')
const Medicine     = require('../models/Medicine')
const { buildTodayMedicines } = require('./doseController')
const { localDateISO, daysAgoISO } = require('../utils/dateUtils')

function todayISO() { return localDateISO() }

// Compute adherence from real dose records for last N days
async function computeAdherence(userId, days = 7) {
  const sinceISO = daysAgoISO(days)
  const doses = await Dose.find({
    userId,
    scheduledDate: { $gte: sinceISO },
  }).lean()

  const scheduled = doses.length
  const taken     = doses.filter((d) => d.status === 'TAKEN').length
  return { taken, scheduled, percentage: scheduled ? Math.round((taken / scheduled) * 100) : 0 }
}

// GET /api/dashboard
async function getDashboard(req, res, next) {
  try {
    const medicines = await buildTodayMedicines(req.userId)
    const adh7d     = await computeAdherence(req.userId, 7)

    const total     = medicines.length
    const taken     = medicines.filter((m) => m.status === 'taken').length
    const pending   = medicines.filter((m) => m.status === 'pending' || m.status === 'missed').length
    const adherence = total ? Math.round((taken / total) * 100) : 0

    res.json({
      medicines,
      stats: { total, taken, pending, adherence },
      weekly: adh7d,
    })
  } catch (err) { next(err) }
}

module.exports = { getDashboard, computeAdherence }
