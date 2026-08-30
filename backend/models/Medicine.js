const mongoose = require('mongoose')

const medicineSchema = new mongoose.Schema(
  {
    userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name:         { type: String, required: true, trim: true },
    dosageAmount: { type: String, required: true },
    dosageUnit:   { type: String, default: 'mg' },
    dosageForm:   { type: String, default: 'tablet' },
    // Formatted display string: "500 mg · 1 tablet"
    dosage:       { type: String },
    time:         { type: String, required: true }, // "8:00 AM"
    frequency:    { type: String, default: 'once-daily' },
    instruction:  { type: String, default: '' },
    quantity:     { type: Number, default: 30 },  // inventory count
    active:       { type: Boolean, default: true },
    // status for Medicines page catalogue: 'active' | 'paused' | 'stopped'
    status:       { type: String, enum: ['active', 'paused', 'stopped'], default: 'active' },
  },
  { timestamps: true },
)

// Auto-build dosage display string
medicineSchema.pre('save', function () {
  if (!this.dosage) {
    this.dosage = `${this.dosageAmount} ${this.dosageUnit} · 1 ${this.dosageForm}`
  }
})

module.exports = mongoose.model('Medicine', medicineSchema)
