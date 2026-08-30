const mongoose = require('mongoose')

const historySchema = new mongoose.Schema(
  {
    userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User',     required: true, index: true },
    medicineId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
    doseId:        { type: mongoose.Schema.Types.ObjectId, ref: 'Dose',     default: null },
    medicineName:  { type: String, required: true },
    dosage:        { type: String },
    scheduledTime: { type: String },
    takenTime:     { type: String, default: null }, // formatted "8:07 AM"
    date:          { type: String, required: true }, // "YYYY-MM-DD"
    dateLabel:     { type: String },                // "Today" / "Yesterday" / "Mon, 26 Aug"
    status:        { type: String, enum: ['taken', 'missed', 'skipped'], default: 'taken' },
  },
  { timestamps: true },
)

historySchema.index({ userId: 1, date: -1 })

module.exports = mongoose.model('History', historySchema)
