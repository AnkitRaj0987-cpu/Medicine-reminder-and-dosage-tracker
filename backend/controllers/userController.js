const User      = require('../models/User')
const { validatePhone } = require('../services/twilioService')

// GET /api/user
async function getUser(req, res, next) {
  try {
    const user = await User.findById(req.userId).select('-password_hash').lean()
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json(user)
  } catch (err) { next(err) }
}

// PUT /api/user
async function updateUser(req, res, next) {
  try {
    const { fullName, email, role, phoneNumber } = req.body
    const updates = {}
    if (fullName !== undefined) updates.fullName = String(fullName).trim()
    if (email    !== undefined) updates.email    = String(email).trim().toLowerCase()
    if (role     !== undefined) updates.role     = role

    // Phone number update — validate E.164 if provided; allow clearing with ''
    if (phoneNumber !== undefined) {
      const cleaned = String(phoneNumber).trim()
      if (cleaned !== '') {
        const check = validatePhone(cleaned)
        if (!check.valid) {
          return res.status(400).json({ error: check.error })
        }
        updates.phoneNumber = cleaned
      } else {
        updates.phoneNumber = ''
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update.' })
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      updates,
      { new: true, runValidators: true },
    ).select('-password_hash').lean()

    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json(user)
  } catch (err) { next(err) }
}

module.exports = { getUser, updateUser }
