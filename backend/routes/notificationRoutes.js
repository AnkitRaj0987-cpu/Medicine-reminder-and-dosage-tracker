const express = require('express')
const router  = express.Router()
const {
  getNotifications,
  markRead,
  markAllRead,
  createNotification,
  testSmsNotification,
} = require('../controllers/notificationController')

router.get('/',           getNotifications)
router.post('/',          createNotification)
router.post('/read-all',  markAllRead)
router.post('/test',      testSmsNotification)   // authenticated SMS test — before /:id/read
router.post('/:id/read',  markRead)

module.exports = router
