// demoUser.js — attaches the single demo user to every request.
// Replace with real JWT auth middleware when authentication is added.
const User = require('../models/User')

async function demoUser(req, res, next) {
  try {
    const user = await User.findOne({ email: 'ankit@example.com' }).lean()
    if (!user) {
      return res.status(503).json({
        error: 'Demo user not found. Please run: npm run seed',
      })
    }
    req.userId = user._id
    req.user   = user
    next()
  } catch (err) {
    next(err)
  }
}

module.exports = demoUser
