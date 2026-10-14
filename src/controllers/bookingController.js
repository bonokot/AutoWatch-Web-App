const bookingService = require('../services/bookingService');

async function createBooking(req, res) {
    try {
        const booking = await bookingService.createBooking(req.body);

        return res.status(201).json({
            message: 'Booking request successfully submitted.',
            data: booking
        });
    }
    catch(error) {
        console.error('Create booking error:', error);
        
        return res.status(400).json({
            message: error.message
        });
    }
}

async function getAllBookings(req, res) {
    try {
        const bookings = await bookingService.getAllBookings();

        return res.status(200).json(bookings);
    }
    catch(error) {
        return res.status(500).json({
            message: error.message
        });
    }
}

async function getBookingById(req, res) {
    try {
        const booking = await bookingService.getBookingById(req.params.id);

        return res.status(200).json(booking);
    }
    catch(error) {
        const status = error.message === "Booking not found." ? 404 : 400;

        return res.status(status).json({
            message: error.message
        });
    }
}

async function getBookingByDriver(req, res) {
    try {
        const bookings = await bookingService.getBookingByDriver(req.params.driverId);

        return res.status(200).json(bookings);
    }
    catch(error) {
        return res.status(400).json({
            message: error.message
        });
    }
}

async function approveBooking(req, res) {
    try {
        const booking = await bookingService.approveBooking(req.params.id, req.body.managerId);

        return res.status(200).json({
            message: 'Booking successfully approved.',
            data: booking
        });
    }
    catch(error) {
        return res.status(400).json({
            message: error.message
        });
    }
}

async function rejectBooking(req, res) {
    try {
        const booking = await bookingService.rejectBooking(req.params.id, req.body.managerId);

        return res.status(200).json({
            message: 'Booking successfully rejected.',
            data: booking
        });
    }
    catch(error) {
        return res.status(400).json({
            message: error.message
        });
    }
}

async function cancelBooking(req, res) {
    try {
        const booking = await bookingService.cancelBooking(req.params.id);

        return res.status(200).json({
            message: 'Booking successfully cancelled.',
            data: booking
        });
    }
    catch(error) {
        return res.status(400).json({
            message: error.message
        })
    }
}

module.exports = {createBooking, getAllBookings, getBookingById, getBookingByDriver, approveBooking, rejectBooking, cancelBooking};