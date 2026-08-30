const Notification = require('../models/Notification')
const User         = require('../models/User')
const { sendTestNotification, validatePhone } = require('../services/twilioService')

// GET /api/notifications
async function getNotifications(req, res, next) {
  try {
    const notifs = await Notification.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()
    res.json(notifs)
  } catch (err) { next(err) }
}

// POST /api/notifications/:id/read
async function markRead(req, res, next) {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { read: true },
      { new: true },
    ).lean()
    if (!notif) return res.status(404).json({ error: 'Notification not found' })
    res.json(notif)
  } catch (err) { next(err) }
}

// POST /api/notifications/read-all
async function markAllRead(req, res, next) {
  try {
    await Notification.updateMany({ userId: req.userId, read: false }, { read: true })
    res.json({ success: true })
  } catch (err) { next(err) }
}

// POST /api/notifications  (in-app create)
async function createNotification(req, res, next) {
  try {
    const { type, title, body, time } = req.body
    const notification = await Notification.create({
      userId: req.userId,
      type:   type  || 'info',
      title:  title || '',
      body:   body  || '',
      time:   time  || '',
      read:   false,
    })
    res.status(201).json(notification)
  } catch (err) { next(err) }
}

// POST /api/notifications/test  — authenticated SMS test
// Sends a test SMS to the logged-in user's phone number.
// Requires authentication. Never allows arbitrary unauthenticated sends.
async function testSmsNotification(req, res, next) {
  try {
    const user = await User.findById(req.userId).select('phoneNumber fullName').lean()
    if (!user) return res.status(404).json({ error: 'User not found' })

    const phone = user.phoneNumber?.trim() || ''
    const phoneCheck = validatePhone(phone)
    if (!phoneCheck.valid) {
      return res.status(400).json({
        error: 'No valid phone number on your account. Add one in Settings → SMS Reminders first.',
      })
    }

    const result = await sendTestNotification({ channel: 'sms', phoneNumber: phone })
    if (!result.success) {
      return res.status(502).json({ error: result.error || 'SMS delivery failed.' })
    }

    res.json({
      success: true,
      demo:    result.demo || false,
      sid:     result.sid  || null,
      message: result.demo
        ? `DEMO mode — no SMS sent. Would have sent to ${phone}.`
        : `Test SMS sent to ${phone}. Check your phone.`,
    })
  } catch (err) { next(err) }
}

module.exports = {
  getNotifications,
  markRead,
  markAllRead,
  createNotification,
  testSmsNotification,
}
