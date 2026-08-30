const express = require('express')
const router  = express.Router()
const {
  getMedicines,
  createMedicine,
  updateMedicine,
  deleteMedicine,
  seedDemoMedicines,
} = require('../controllers/medicineController')

router.post('/seed-demo', seedDemoMedicines)   // must be before /:id routes
router.get('/',     getMedicines)
router.post('/',    createMedicine)
router.put('/:id',  updateMedicine)
router.delete('/:id', deleteMedicine)

module.exports = router
