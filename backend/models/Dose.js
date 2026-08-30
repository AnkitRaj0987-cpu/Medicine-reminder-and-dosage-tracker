const mongoose = require('mongoose')

// Status lifecycle: UPCOMING → DUE → TAKEN | MISSED | SNOOZED
const STATUSES = ['UPCOMING', 'DUE', 'TAKEN', 'MISSED', 'SNOOZED']

// SMS notification status for idempotency
const SMS_STATUSES = ['pending', 'sent', 'failed', 'skipped']

const doseSchema = new mongoose.Schema(
  {
    medicineId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true, index: true },
    userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User',     required: true, index: true },
    scheduledTime: { type: String, required: true }, // "8:00 AM" — display string
    scheduledDate: { type: String, required: true }, // "YYYY-MM-DD"
    status:        { type: String, enum: STATUSES, default: 'UPCOMING' },
    takenAt:       { type: Date,   default: null },
    snoozedUntil:  { type: Date,   default: null },

    // ── SMS idempotency fields ─────────────────────────────────────────────
    // smsStatus tracks whether a reminder SMS has been attempted for this dose.
    // 'pending'  — not yet attempted
    // 'sent'     — Twilio accepted the message
    // 'failed'   — Twilio returned an error (allows retry / manual follow-up)
    // 'skipped'  — SMS reminders disabled for this user at send time
    smsStatus:        { type: String, enum: SMS_STATUSES, default: 'pending' },
    smsReminderSentAt: { type: Date, default: null },
  },
  { timestamps: true },
)

// Compound index: fast lookup of "all doses for user X on date Y"
doseSchema.index({ userId: 1, scheduledDate: 1 })

// Index for the scheduler: find DUE doses that haven't had an SMS sent yet
doseSchema.index({ status: 1, smsStatus: 1 })

module.exports = mongoose.model('Dose', doseSchema)
