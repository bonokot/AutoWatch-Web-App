const bookingController = require('../controllers/bookingController');
const express = require('express');
const router = express.Router();

router.post('/', bookingController.createBooking);
router.get('/', bookingController.getAllBookings);
router.get('/:id', bookingController.getBookingById);
router.get('/driver/:driverId', bookingController.getBookingByDriver);
router.patch('/:id/approve', bookingController.approveBooking);
router.patch('/:id/reject', bookingController.rejectBooking);
router.patch('/:id/cancel', bookingController.cancelBooking);

module.exports = router;