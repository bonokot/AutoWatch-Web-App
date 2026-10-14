const bookingRepo = require('../repositories/bookingRepository');

async function createBooking(bookingData) {
    const {vehicleId, driverId, startDateTime, endDateTime, purpose} = bookingData;

    if(!vehicleId || !driverId || !startDateTime || !endDateTime || !purpose?.trim()) {
        throw new Error('Please complete all the required booking fields.');
    }

    const start = new Date(startDateTime);
    const end = new Date(endDateTime);

    if(Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
        throw new Error('The booking can only end after its start time.');
    }

    const vehicle = await bookingRepo.getVehicle(vehicleId);

    if(!vehicle) {
        throw new Error('The vehicle does not exist.');
    }

    if(['Maintenance', 'Inactive'].includes(vehicle.availabilityStatus)) {
        throw new Error('You cannot book vehicles that are under maintenance or inactive.');
    }

    const driver = await bookingRepo.getDriver(driverId);

    if(!driver) {
        throw new Error('This driver does not exist.');
    }

    return bookingRepo.createBooking({
        vehicleId, 
        driverId, 
        startDateTime, 
        endDateTime, 
        purpose: purpose.trim()
    });
}

async function getAllBookings() {
    return await bookingRepo.getAllBookings();
}

async function getBookingById(bookingId) {
    const booking = await bookingRepo.getBookingById(bookingId);

    if(!booking) {
        throw new Error('The booking could not be found.')
    }

    return booking;
}

async function getBookingByDriver(driverId) {
    const driver = await bookingRepo.getDriver(driverId);

    if(!driver) {
        throw new Error('The driver could not be found.');
    }

    return await bookingRepo.getBookingByDriver(driverId);
}

async function approveBooking(bookingId, managerId) {
    const booking = await this.getBookingById(bookingId);

    if(booking.bookingStatus !== 'Pending') {
        throw new Error('Only pending bookings can be approved.');
    }

    const vehicle = await bookingRepo.getVehicle(booking.vehicleId);

    if(!vehicle || ['Maintenance', 'Inactive'].includes(vehicle.availabilityStatus)) {
        throw new Error('This vehicle is not available for booking.');
    }

    const bookingConflicts = await bookingRepo.getConflictingBookings({
        bookingId: booking.bookingId,
        vehicleId: booking.vehicleId,
        driverId: booking.driverId,
        startDateTime: booking.startDateTime,
        endDateTime: booking.endDateTime
    });

    if(bookingConflicts > 0) {
        throw new Error('This booking conflicts with another booking that has already been approved.');
    }

    return await bookingRepo.reviewBooking(bookingId, managerId, 'Approved');
}

async function rejectBooking(bookingId, managerId) {
    const booking = await this.getBookingById(bookingId);

    if(booking.bookingStatus !== 'Pending') {
        throw new Error('Only pending bookings can be rejected.');
    }

    return await bookingRepo.reviewBooking(bookingId, managerId, 'Rejected');
}

async function cancelBooking(bookingId) {
    const booking = await this.getBookingById(bookingId);

    if(!['Pending', 'Approved'].includes(booking.bookingStatus)) {
        throw new Error('Only bookings that are pending or approved can be cancelled.');
    }

    return await bookingRepo.updateStatus(bookingId, 'Cancelled');
}

module.exports = {createBooking, getAllBookings, getBookingById, getBookingByDriver, approveBooking, rejectBooking, cancelBooking};