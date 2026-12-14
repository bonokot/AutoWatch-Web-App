const bookingService = require('../services/bookingService');

//log booking failures and return known errors
async function sendError(response, error) {
    console.error('Booking request failed:', {
        code: error.code,
        message: error.message,
        stack: error.stack
    });

    return response.status(error.statusCode || 500).json({
        message: error.statusCode
            ? error.message
            : 'Unable to complete the booking request.'
    });
}

//submit a booking request and return the newly created booking
async function createBooking(req, res) {
    try {
        const requestBody = req.body || {};
        
        const bookingData = {
            vehicleId: requestBody.vehicleId,
            driverId: req.user.userId,
            startDateTime: requestBody.startDateTime,
            endDateTime: requestBody.endDateTime,
            purpose: requestBody.purpose
        };

        const booking = await bookingService.createBooking(req.user.userId, bookingData);
        return res.status(201).json({ message: 'Booking req submitted for review.', data: booking });
    } catch (error) { return sendError(res, error); }
}

//return all bookings for the manager's booking list
async function getAllBookings(req, res) {
    try { 
        return res.json({ 
            data: await bookingService.getAllBookings() 
        }); 
    }
    catch (error) { 
        return sendError(res, error); 
    }
}

//pass the booking to the shared review handler with an approved status
async function approveBooking(req, res) {
    reviewBooking(req, res, 'Approved');
}

//pass the booking to the shared review handler with a rejected status
async function rejectBooking (req, res) {
    reviewBooking(req, res, 'Rejected');
}

//submit the manager's review decision and return the updated booking
async function reviewBooking(req, res, status) {
    try {
        const booking = await bookingService.reviewBooking(req.params.id, req.user, status);
        return res.json({ 
            message: `Booking ${status.toLowerCase()}.`, 
            data: booking 
        });
    } catch (error) { 
        return sendError(res, error); 
    }
}

//return all bookings belonging to the authenticated driver
async function getMyBookings (req, res) {
    try {
        const bookings = await bookingService.getDriverBookings(req.user.userId, req.user);
        return res.json({ 
            data: bookings 
        });
    } catch (error) { 
        return sendError(res, error); 
    }
}

//validate the requested driver ID and retrieve bookings permitted for the current user
async function getDriverBookings(req, res) {
    try {
        const driverId = Number(req.params.driverId);

        if (!Number.isSafeInteger(driverId) || driverId <= 0) {
            return res.status(400).json({ 
                message: 'Invalid driver ID.' 
            });
        }

        const bookings = await bookingService.getDriverBookings(driverId, req.user);
        return res.json({ 
            data: bookings 
        });
    } catch (error) { 
        return sendError(res, error); 
    }
}

//retrieve one booking using the current user's access permissions
async function getBooking(req, res) {
    try {
        const booking = await bookingService.getBooking(req.params.id, req.user);
        return res.json({ 
            data: booking 
        });
    } catch (error) { 
        return sendError(res, error); 
    }
}

//request cancellation and return the updated booking
async function cancelBooking (req, res) {
    try {
        const booking = await bookingService.cancelBooking(req.params.id, req.user);
        return res.json({ 
            message: 'Booking cancelled.', 
            data: booking 
        });
    } catch (error) { 
        return sendError(res, error); 
    }
}

module.exports = {createBooking, 
    getAllBookings, 
    getBooking, 
    approveBooking,
    rejectBooking,
    cancelBooking,
    getDriverBookings,
    getMyBookings
};