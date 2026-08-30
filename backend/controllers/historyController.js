const History = require('../models/History')
const { daysAgoISO } = require('../utils/dateUtils')

// GET /api/history
async function getHistory(req, res, next) {
  try {
    const { days = 30 } = req.query
    const sinceISO = daysAgoISO(Number(days))

    const history = await History.find({
      userId: req.userId,
      date:   { $gte: sinceISO },
    })
      .sort({ date: -1, createdAt: -1 })
      .lean()

    res.json(history)
  } catch (err) { next(err) }
}

module.exports = { getHistory }
