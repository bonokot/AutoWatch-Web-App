const tripRepo = require('./tripRepository');

//throw a request error with the HTTP status expected by the controller
function fail(message, statusCode = 400) {
    throw Object.assign(new Error(message), { statusCode });
}

//validate timestamps and interpret values without a timezone as Johannesburg local time
function parseTime(value) {
    if (typeof value !== 'string') return new Date(NaN);

    const text = value.trim().replace(' ', 'T');

    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?$/i.exec(text);

    if (!match) return new Date(NaN);

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6] || 0);

    const calendar = new Date(Date.UTC(year, month - 1, day));

    if (
        calendar.getUTCFullYear() !== year ||
        calendar.getUTCMonth() !== month - 1 ||
        calendar.getUTCDate() !== day ||
        hour > 23 ||
        minute > 59 ||
        second > 59
    ) {
        return new Date(NaN);
    }

    const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(text);
    const date = new Date(
        hasTimezone ? text : `${text}+02:00`
    );

    //remove milliseconds to match the database's whole-second time precision.
    date.setMilliseconds(0);

    return date;
}

//format a timestamp as a Johannesburg local date and time for database storage
function sqlTime(date) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Johannesburg',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, value])
    );

    return `${values.year}-${values.month}-${values.day} ` + `${values.hour}:${values.minute}:${values.second}`;
}

//validate an odometer reading and convert it to integer hundredths for comparison
function odometerCents(value) {
    const text = String(value ?? '').trim();

    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(text)) {
        fail('Odometer readings must be non-negative numbers with no more than two decimal places.');
    }

    return Math.round(Number(text) * 100);
}

//retrieve trips belonging to the supplied driver
async function getMyTrips(userId) {
    return tripRepo.getMyTrips(userId);
}

//validate the actual journey and record it against an approved booking within a transaction
async function completeBooking(bookingId, userId, body) {
    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
        fail('Invalid booking ID.');
    }

    return tripRepo.withLockedBooking(
        bookingId,
        async (booking, existingTrip, connection) => {
            //require booking ownership, Approved status and no previously recorded trip
            if (Number(booking.driverId) !== Number(userId)) {
                fail('Booking could not be found.', 404);
            }

            if (existingTrip) {
                fail('A trip has already been recorded for this booking.', 409);
            }

            if (booking.bookingStatus !== 'Approved') {
                fail('Only approved bookings can be completed.', 409);
            }

            //require valid trip times, a start at or after booking start and an end no later than now
            const startDate = parseTime(body.startDateTime);
            const endDate = parseTime(body.endDateTime);
            const bookingStart = parseTime(booking.startDateTime);

            if (
                !Number.isFinite(startDate.getTime()) ||
                !Number.isFinite(endDate.getTime()) ||
                !Number.isFinite(bookingStart.getTime()) ||
                endDate.getTime() <= startDate.getTime()) {
                fail('Enter valid dates. The trip must end after it starts.');
            }

            if (startDate.getTime() < bookingStart.getTime()) {
                fail('The actual start cannot be before the booking starts.');
            }

            if (endDate.getTime() > Date.now()) {
                fail('Record the trip after the journey has finished.');
            }

            //calidate both odometer readings and reject a closing reading below the opening reading
            const startCents = odometerCents(
                body.startOdometerReading
            );

            const endCents = odometerCents(
                body.endOdometerReading
            );

            if (endCents < startCents) {
                fail('The closing odometer cannot be lower than the opening odometer.');
            }

            const purpose = typeof body.tripPurpose === 'string' ? body.tripPurpose.trim() : booking.purpose.trim();

            if (!purpose || purpose.length > 255) {
                fail('Enter a purpose containing 1–255 characters.');
            }

            return tripRepo.insertTrip(connection, booking, {
                    startDateTime: sqlTime(startDate),
                    endDateTime: sqlTime(endDate),
                    startOdometer: (startCents / 100).toFixed(2),
                    endOdometer: (endCents / 100).toFixed(2),
                    purpose
                }
            );
        }
    );
}

//confirm that the trip exists and has no booking link before allowing manual changes
async function assertUnlinked(tripId) {
    if (!Number.isSafeInteger(tripId) || tripId <= 0) {
        fail('Invalid trip ID.');
    }

    const trip = await tripRepo.getTrip(tripId);

    if (!trip) fail('Trip could not be found.', 404);

    if (trip.bookingId !== null) {
        fail('Booking-linked trips cannot be changed through the manual trip endpoint.', 409);
    }
}

module.exports = {getMyTrips, completeBooking, assertUnlinked};