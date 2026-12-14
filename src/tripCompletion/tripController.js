const tripService = require('./tripService');

//return known request errors and log unexpected failures
function sendError(res, error) {
    if (!error.statusCode) {
        console.error('Trip completion failed:', error);
    }

    return res.status(error.statusCode || 500).json({
        message: error.statusCode
            ? error.message
            : 'Unable to complete the trip.'
    });
}

//return recorded trips belonging to the authenticated driver
async function getMyTrips (req, res) {
    try {
        const trips = await tripService.getMyTrips(
            req.user.userId
        );

        return res.json({ data: trips });
    } catch (error) {
        return sendError(res, error);
    }
};

//submit the driver's actual trip details and return the completed trip record
async function completeBooking (req, res) {
    try {
        const trip = await tripService.completeBooking(
            Number(req.params.bookingId),
            req.user.userId,
            req.body || {}
        );

        return res.status(201).json({
            message: 'Trip recorded and booking completed.',
            data: trip
        });
    } catch (error) {
        return sendError(res, error);
    }
};

//block changes to booking-linked trips and pass permitted requests to the next handler
async function guardUnlinked (req, res, next) {
    try {
        await tripService.assertUnlinked(
            Number(req.params.tripId)
        );

        return next();
    } catch (error) {
        return sendError(res, error);
    }
};

module.exports = {getMyTrips, completeBooking, guardUnlinked};