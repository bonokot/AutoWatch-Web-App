const express = require('express');
const authenticationMiddleWare = require('../middleware/authenticationMiddleware.js');
const tripController = require('./tripController');

const {authenticateToken, authoriseRoles} = authenticationMiddleWare;

const router = express.Router();

//allow authenticated drivers to retrieve their own recorded trips
router.get('/my', authenticateToken, authoriseRoles('Driver'), tripController.getMyTrips);
//allow drivers to record a completed journey against their approved booking
router.post('/bookings/:bookingId/complete', authenticateToken, authoriseRoles('Driver'), tripController.completeBooking);
router.put('/:tripId', authenticateToken, authoriseRoles('Manager'), tripController.guardUnlinked);
router.delete('/:tripId', authenticateToken, authoriseRoles('Manager'), tripController.guardUnlinked);

module.exports = router;