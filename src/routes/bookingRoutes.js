const express = require('express');
const authenticationMiddleware = require('../middleware/authenticationMiddleware.js');
const bookingController = require('../controllers/bookingController.js');

//require authentication for every booking endpoint
const { authenticateToken, authoriseRoles } = authenticationMiddleware;
const router = express.Router();

router.use(authenticateToken);
//allow drivers to request bookings and managers to retrieve all bookings
router.post('/', authoriseRoles('Driver'), bookingController.createBooking);
router.get('/', authoriseRoles('Manager'), bookingController.getAllBookings);

//allow booking retrieval and cancellation routes with access checks in the service
router.get('/my', authoriseRoles('Driver'), bookingController.getMyBookings);
router.get('/driver/:driver_id', authoriseRoles('Driver', 'Manager'), bookingController.getDriverBookings);
router.get('/:id', authoriseRoles('Driver', 'Manager'), bookingController.getBooking);
router.patch('/:id/cancel', authoriseRoles('Driver', 'Manager'), bookingController.cancelBooking);
//restrict approval and rejection of bookings to managers
router.patch('/:id/approve', authoriseRoles('Manager'), bookingController.approveBooking);
router.patch('/:id/reject', authoriseRoles('Manager'), bookingController.rejectBooking);

module.exports = router;