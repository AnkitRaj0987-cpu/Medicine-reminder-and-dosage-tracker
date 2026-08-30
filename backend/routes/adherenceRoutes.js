const express = require('express')
const router  = express.Router()
const { getAdherence7d, getAdherence30d } = require('../controllers/adherenceController')

router.get('/7d',  getAdherence7d)
router.get('/30d', getAdherence30d)

module.exports = router
