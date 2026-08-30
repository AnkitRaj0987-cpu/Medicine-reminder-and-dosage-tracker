const Settings = require('../models/Settings')

// Allowed sub-document groups and their known boolean keys.
// Used to build dot-notation $set updates so a single-key patch
// does NOT wipe sibling keys in the same group.
const BOOLEAN_GROUPS = {
  reminders: [
    'medicationReminders',
    'missedDoseReminders',
    'upcomingDoseReminders',
  ],
  notifications: [
    'inAppNotifications',
    'doseTakenConfirmations',
    'caregiverUpdates',
  ],
  smsReminders: [
    'enabled',
  ],
}

// GET /api/settings
async function getSettings(req, res, next) {
  try {
    let settings = await Settings.findOne({ userId: req.userId }).lean()
    if (!settings) {
      const created = await Settings.create({ userId: req.userId })
      settings = created.toObject()
    }
    res.json(settings)
  } catch (err) { next(err) }
}

// PUT /api/settings
// Accepts { reminders, notifications, smsReminders } — each is an object
// with one or more boolean keys. Uses dot-notation $set so partial patches
// don't wipe sibling keys.
async function updateSettings(req, res, next) {
  try {
    const dotSet = {}

    for (const [group, allowedKeys] of Object.entries(BOOLEAN_GROUPS)) {
      const patch = req.body[group]
      if (!patch || typeof patch !== 'object') continue

      for (const key of allowedKeys) {
        if (patch[key] !== undefined) {
          dotSet[`${group}.${key}`] = Boolean(patch[key])
        }
      }
    }

    if (Object.keys(dotSet).length === 0) {
      return res.status(400).json({ error: 'No valid settings fields provided.' })
    }

    const settings = await Settings.findOneAndUpdate(
      { userId: req.userId },
      { $set: dotSet },
      { new: true, upsert: true, runValidators: true },
    ).lean()

    res.json(settings)
  } catch (err) { next(err) }
}

module.exports = { getSettings, updateSettings }
