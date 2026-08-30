const mongoose = require('mongoose')

const settingsSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    reminders: {
      medicationReminders:   { type: Boolean, default: true },
      missedDoseReminders:   { type: Boolean, default: true },
      upcomingDoseReminders: { type: Boolean, default: true },
    },
    notifications: {
      inAppNotifications:     { type: Boolean, default: true },
      doseTakenConfirmations: { type: Boolean, default: true },
      caregiverUpdates:       { type: Boolean, default: true },
    },
    // SMS reminder preferences — added for Twilio integration
    smsReminders: {
      enabled: { type: Boolean, default: false },
    },
  },
  { timestamps: true },
)

module.exports = mongoose.model('Settings', settingsSchema)
