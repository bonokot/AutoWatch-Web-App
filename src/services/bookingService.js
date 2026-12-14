const bookingRepo = require('../repositories/bookingRepository');

//define a dedicated error type for booking validation and business rules
class BookingError extends Error {
    constructor(message, status_code = 400) {
        super(message);
        status_code = status_code;
    }
}

//validate date values and interpret timestamps without an offset as Johannesburg time
async function parseDate(value) {
    if (value instanceof Date) return value;

    if (typeof value !== 'string' || !value.trim()) return new Date(NaN);

    const text = value.trim().replace(' ', 'T');
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?$/i.exec(text);

    if (!match) return new Date(NaN);

    const [, year, month, day, hour, minute, second = '0'] = match.map((part, index) => index ? Number(part) : part);
    //check calendar and clock values to reject impossible dates and times
    const calendar = new Date(Date.UTC(year, month - 1, day));

    if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day
        || hour > 23 || minute > 59 || (match[6] !== undefined && second > 59)) return new Date(NaN);

    const has_zone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(text);

    return new Date(has_zone ? text : `${text}+02:00`);
}

//format a timestamp as a Johannesburg local date and time for MySQL storage
async function toSqlDateTime(date) {
    const timeParts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(date);

    const values = Object.fromEntries(timeParts.map(({ type, value }) => [type, value]));

    return `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`;
}

//convert stored booking dates to UTC ISO strings for API responses
async function serialiseBooking(row) {
    const startDate = await parseDate(row.startDateTime);
    const endDate = await parseDate(row.endDateTime);

    return {
        ...row,
        startDateTime: Number.isNaN(startDate.getTime()) ? null : startDate.toISOString(),
        endDateTime: Number.isNaN(endDate.getTime()) ? null : endDate.toISOString(),
    };
}

//reject the request if the supplied user ID does not belong to a driver
async function requireDriver(driverId) {
    if (!await bookingRepo.getDriver(driverId)) throw new BookingError('This driver does not exist.', 404);
}

//validate a future booking request before storing it with Pending status
async function createBooking(userId, body) {
    const vehicleId = Number(body.vehicleId);
    const startDate = await parseDate(body.startDateTime);
    const endDate = await parseDate(body.endDateTime);
    const purpose = typeof body.purpose === 'string' ? body.purpose.trim() : '';

    //require a positive vehicle ID, a journey purpose and a valid future date range
    if (!Number.isSafeInteger(vehicleId) || vehicleId <= 0 || !purpose) {
        throw new BookingError('Select a vehicle and enter a journey purpose.');
    }

    if (!(startDate instanceof Date) || !(endDate instanceof Date) || !Number.isFinite(startDate.getTime()) 
        || !Number.isFinite(endDate.getTime()) || endDate.getTime() <= startDate.getTime()) {
        throw new BookingError('Enter valid dates; the end must be after the start.');
    }

    if (startDate.getTime() <= Date.now()) {
        throw new BookingError('The booking must start in the future.');
    } 

    //confirm that the driver exists and the vehicle permits booking requests
    await requireDriver(userId);

    const vehicle = await bookingRepo.getVehicle(vehicleId);
    if (!vehicle) {
        throw new BookingError('This vehicle does not exist.', 404);
    } 

    if (!['Available', 'Allocated'].includes(vehicle.availabilityStatus)) {
        throw new BookingError('This vehicle is not available for booking.', 409);
    }

    const booking = {
        vehicleId: vehicleId,
        driverId: userId,
        startDateTime: await toSqlDateTime(startDate),
        endDateTime: await toSqlDateTime(endDate),
        purpose,
    };

    //reject overlaps with approved bookings for either the vehicle or the driver
    const conflicts = await bookingRepo.getConflictingBookings({ ...booking, bookingId: 0 });
    if (conflicts.length > 0) {
        throw new BookingError('An approved booking conflicts with these dates.', 409);
    } 

    return serialiseBooking(await bookingRepo.createBooking(booking));
}

//retrieve a driver's bookings while preventing drivers from viewing another driver's list
async function getDriverBookings(driverId, currentUser) {
    if (currentUser.role === 'Driver' && Number(currentUser.userId) !== Number(driverId)) {
        throw new BookingError('You can only view your own bookings.', 403);
    }

    await requireDriver(driverId);

    const rows = await bookingRepo.getDriverBookings(driverId);
    if (!Array.isArray(rows)) throw new Error('Unexpected booking repository response.');
    return Promise.all(rows.map(serialiseBooking));
}

//retrieve a specific booking while hiding other drivers' bookings from the current driver
async function getBooking(bookingId, currentUser) {
    const booking = await bookingRepo.getBooking(bookingId);

    if (!booking || (currentUser.role === 'Driver' && Number(booking.driverId) !== Number(currentUser.userId))) {
        throw new BookingError('This booking could not be found.', 404);
    }

    return serialiseBooking(booking);
}

//retrieve all bookings and format their dates for API responses
async function getAllBookings() {
    const rows = await bookingRepo.getAllBookings();
    return Promise.all(rows.map(serialiseBooking));
}

//allow managers to approve or reject pending bookings within a locked transaction
async function reviewBooking(bookingId, currentUser, status) {
    if (currentUser.role !== 'Manager') {
        throw new BookingError('Manager access required.', 403);
    }

    if (!['Approved', 'Rejected'].includes(status)) {
        throw new BookingError('Invalid review status.');
    }

    const result = await bookingRepo.withLockedBooking(bookingId, async (booking, vehicle, connection) => {
        if (!booking) {
            throw new BookingError('This booking could not be found.', 404);
        }

        if (booking.bookingStatus !== 'Pending') {
            throw new BookingError('Only pending bookings can be reviewed.', 409);
        }

        //recheck vehicle availability and approved booking conflicts before approval
        if (status === 'Approved') {
            if (!vehicle || !['Available', 'Allocated'].includes(vehicle.availabilityStatus)) {
                throw new BookingError('This vehicle is not available for booking.', 409);
            }

            const conflicts = await bookingRepo.getConflictingBookings(booking, connection);
            if (conflicts.length) {
                throw new BookingError('This booking conflicts with an approved booking.', 409);
            }
        }

        return bookingRepo.reviewBooking(bookingId, currentUser.userId, status, connection);
    });

    return serialiseBooking(result);
}

//cancel a pending or approved booking after checking ownership within a locked transaction
async function cancelBooking(bookingId, currentUser) {
    const result = await bookingRepo.withLockedBooking(bookingId, async (booking, vehicle, connection) => {
        if (!booking || (currentUser.role === 'Driver' && Number(booking.driverId) !== Number(currentUser.userId))) {
            throw new BookingError('This booking could not be found.', 404);
        }

        if (!['Pending', 'Approved'].includes(booking.bookingStatus)) {
            throw new BookingError('Only pending or approved bookings can be cancelled.', 409);
        }

        return bookingRepo.updateStatus(bookingId, 'Cancelled', connection);
    });

    return serialiseBooking(result);
    }

module.exports = {
    requireDriver, 
    createBooking, 
    getDriverBookings, 
    getBooking, 
    getAllBookings,
    reviewBooking,
    cancelBooking
};