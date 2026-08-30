/**
 * reminderScheduler.js
 *
 * Polls MongoDB for DUE doses whose smsStatus is still 'pending',
 * looks up the user's phone number + SMS preference, then fires
 * a Twilio reminder via twilioService.
 *
 * Idempotency: each dose's smsStatus is updated atomically with
 * findOneAndUpdate before the SMS is sent, so if the process
 * restarts mid-flight the dose won't be sent twice.
 *
 * The scheduler only runs while the Node process is alive.
 * For production, a cron job or message queue (e.g. BullMQ) is
 * recommended — this interval-based approach is suitable for
 * demo / small-scale deployments.
 */

'use strict'

const Dose     = require('../models/Dose')
const User     = require('../models/User')
const Settings = require('../models/Settings')
const { sendMedicationReminder } = require('./twilioService')
const { localDateISO }           = require('../utils/dateUtils')

let _timer = null
let _running = false   // guard against overlapping ticks

// ── Helpers ───────────────────────────────────────────────────────────────────

function nowTimeStr() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

/**
 * Main tick — called every REMINDER_POLL_MS milliseconds.
 * Finds all today's DUE doses with smsStatus='pending',
 * claims each one atomically, then sends the SMS.
 */
async function tick() {
  if (_running) return    // skip if previous tick is still processing
  _running = true

  try {
    const todayISO = localDateISO()

    // Find DUE doses for today that haven't been SMS'd yet.
    // We only select _id here; we then use findOneAndUpdate to claim
    // each one atomically before doing any I/O.
    const candidates = await Dose.find({
      scheduledDate: todayISO,
      status:        { $in: ['DUE', 'UPCOMING'] },
      smsStatus:     'pending',
    }).select('_id').lean()

    for (const { _id } of candidates) {
      // Atomic claim: set smsStatus to 'sent' (optimistic) only if still 'pending'.
      // This prevents double-sends if two processes run in parallel.
      const dose = await Dose.findOneAndUpdate(
        { _id, smsStatus: 'pending' },           // only claim if still pending
        { smsStatus: 'sent', smsReminderSentAt: new Date() },
        { returnDocument: 'before' }              // return old doc to read fields
      ).populate('medicineId').lean()

      if (!dose) continue   // already claimed by another tick

      // ── Check user preferences ──────────────────────────────────────────
      const [user, settings] = await Promise.all([
        User.findById(dose.userId).select('phoneNumber fullName').lean(),
        Settings.findOne({ userId: dose.userId }).lean(),
      ])

      const smsEnabled = settings?.smsReminders?.enabled === true
      const phone      = user?.phoneNumber?.trim() || ''

      if (!smsEnabled || !phone) {
        // Roll back to 'skipped' — no phone or SMS disabled
        await Dose.findByIdAndUpdate(_id, {
          smsStatus: 'skipped',
          smsReminderSentAt: null,
        })
        continue
      }

      // ── Send reminder ────────────────────────────────────────────────────
      const med    = dose.medicineId
      const result = await sendMedicationReminder({
        channel:       'sms',
        phoneNumber:   phone,
        medicineName:  med?.name  || 'your medicine',
        dosage:        med?.dosage || '',
        scheduledTime: dose.scheduledTime,
      })

      if (!result.success) {
        // Mark as failed so a future retry or manual action is possible
        await Dose.findByIdAndUpdate(_id, {
          smsStatus: 'failed',
          smsReminderSentAt: null,
        })
        console.error(
          `[reminderScheduler] SMS failed for dose ${_id}: ${result.error}`,
        )
      }
      // If success, smsStatus='sent' is already persisted from the atomic claim above
    }
  } catch (err) {
    console.error('[reminderScheduler] tick error:', err.message)
  } finally {
    _running = false
  }
}

/**
 * Start the scheduler.
 * Safe to call multiple times — only one interval runs at a time.
 */
function start() {
  if (_timer) return   // already running

  const pollMs = Math.max(5000, parseInt(process.env.REMINDER_POLL_MS, 10) || 60_000)
  console.log(`[reminderScheduler] started — polling every ${pollMs / 1000}s`)

  // Run once immediately so there's no initial dead period after server start
  tick().catch((e) => console.error('[reminderScheduler] initial tick error:', e.message))

  _timer = setInterval(() => {
    tick().catch((e) => console.error('[reminderScheduler] tick error:', e.message))
  }, pollMs)

  // Don't block process exit
  if (_timer.unref) _timer.unref()
}

/**
 * Stop the scheduler (used in tests and graceful shutdown).
 */
function stop() {
  if (_timer) {
    clearInterval(_timer)
    _timer = null
    console.log('[reminderScheduler] stopped')
  }
}

/**
 * Expose tick for direct use in tests (without the interval).
 */
module.exports = { start, stop, tick }
