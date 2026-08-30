const express = require('express')
const router  = express.Router()
const {
  getCaregiver,
  inviteCaregiver,
  removeCaregiver,
} = require('../controllers/caregiverController')

router.get('/',       getCaregiver)
router.post('/invite', inviteCaregiver)
router.delete('/',    removeCaregiver)

module.exports = router
