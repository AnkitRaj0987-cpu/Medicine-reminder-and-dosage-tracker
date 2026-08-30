const express = require('express')
const router  = express.Router()
const {
  getTodayDoses,
  markTaken,
  snoozeDose,
  markMissed,
} = require('../controllers/doseController')

router.get('/today',          getTodayDoses)
router.post('/:id/taken',     markTaken)
router.post('/:id/snooze',    snoozeDose)
router.post('/:id/missed',    markMissed)

module.exports = router
