const Dose = require('../models/Dose')
const { daysAgoISO } = require('../utils/dateUtils')

function isoOffset(daysAgo) { return daysAgoISO(daysAgo) }

function dayLabel(iso) {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-IN', { weekday: 'short' })
}

// Build per-day adherence rows for the last N days
async function buildAdherenceRows(userId, totalDays) {
  const rows = []
  for (let i = totalDays - 1; i >= 0; i--) {
    const iso    = isoOffset(i)
    const doses  = await Dose.find({ userId, scheduledDate: iso }).lean()
    const sched  = doses.length
    const taken  = doses.filter((d) => d.status === 'TAKEN').length
    const pct    = sched ? Math.round((taken / sched) * 100) : null
    rows.push({
      date:      iso,
      day:       dayLabel(iso),
      taken,
      scheduled: sched,
      percentage: pct,
      isToday:   i === 0,
    })
  }
  return rows
}

// GET /api/adherence/7d
async function getAdherence7d(req, res, next) {
  try {
    const rows = await buildAdherenceRows(req.userId, 7)
    res.json(rows)
  } catch (err) { next(err) }
}

// GET /api/adherence/30d  — returns weekly buckets (4 rows)
async function getAdherence30d(req, res, next) {
  try {
    const daily = await buildAdherenceRows(req.userId, 28) // 4 × 7 days
    // Bucket into 4 weeks
    const weeks = []
    for (let w = 0; w < 4; w++) {
      const slice  = daily.slice(w * 7, w * 7 + 7)
      const sched  = slice.reduce((s, r) => s + r.scheduled, 0)
      const taken  = slice.reduce((s, r) => s + r.taken, 0)
      const pct    = sched ? Math.round((taken / sched) * 100) : null
      weeks.push({
        day:       `Wk ${w + 1}`,
        taken,
        scheduled: sched,
        percentage: pct,
        isToday:   false,
      })
    }
    res.json(weeks)
  } catch (err) { next(err) }
}

module.exports = { getAdherence7d, getAdherence30d }
