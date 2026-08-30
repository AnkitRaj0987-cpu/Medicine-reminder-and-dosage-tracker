const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type:   { type: String, enum: ['taken', 'missed', 'upcoming', 'info', 'low_inventory'], default: 'info' },
    title:  { type: String, required: true },
    body:   { type: String, required: true },
    // "8:07 AM" — human-readable, generated at creation time
    time:   { type: String },
    read:   { type: Boolean, default: false },
  },
  { timestamps: true },
)

notificationSchema.index({ userId: 1, createdAt: -1 })

module.exports = mongoose.model('Notification', notificationSchema)
