const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true }, // bcryptjs hash only, never plaintext
    role:     { type: String, default: 'Patient' },
    // Derived convenience field — first name, kept in sync via hooks below
    name:     { type: String },
    // Optional — needed for SMS reminders; not required so existing accounts are unaffected
    phoneNumber: { type: String, default: '' },
  },
  { timestamps: true },
)

// Keep `name` in sync with `fullName`
userSchema.pre('save', function () {
  this.name = this.fullName.trim().split(/\s+/)[0]
})

userSchema.pre('findOneAndUpdate', function () {
  const update = this.getUpdate()
  if (update && update.fullName) {
    update.name = update.fullName.trim().split(/\s+/)[0]
  }
})

module.exports = mongoose.model('User', userSchema)
