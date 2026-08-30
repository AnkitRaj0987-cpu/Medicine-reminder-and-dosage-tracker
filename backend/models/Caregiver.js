const mongoose = require('mongoose')

const caregiverSchema = new mongoose.Schema(
  {
    userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    status:       { type: String, enum: ['none', 'invited', 'connected'], default: 'none' },
    name:         { type: String, default: '' },
    email:        { type: String, default: '' },
    relationship: { type: String, default: '' },
    invitedAt:    { type: Date, default: null },
  },
  { timestamps: true },
)

module.exports = mongoose.model('Caregiver', caregiverSchema)
