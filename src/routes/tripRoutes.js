const tripContoller = require('../controllers/tripController');
const express = require('express');
const router = express.Router();

router.post('/', tripContoller.createTrip);
router.get('/', tripContoller.getAllTrips);
router.get('/:id', tripContoller.getTripById);
router.put('/:id', tripContoller.updateTrip);
router.delete('/:id', tripContoller.deleteTrip);

module.exports = router;