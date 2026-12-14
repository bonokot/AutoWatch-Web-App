import { api } from './api';

const driverEndpoints = {
    fleet: '/vehicles',
    myBookings: '/bookings/my',
    createBooking: '/bookings',
};

//extract response payloads and validate list responses for portal pages
function unwrapData(result) {
    return result?.data ?? result;
}

function readList(result, list_key) {
    const payload = unwrapData(result);
    const rows = Array.isArray(payload) ? payload : payload?.[list_key];
    if (!Array.isArray(rows)) {
        throw new Error('The server returned an unexpected list response.');
    }

    return rows;
}

//standardise statuses and map vehicle and booking records into portal display fields
function normaliseStatus(status) {
    return typeof status === 'string' ? status.trim().toUpperCase().replaceAll(' ', '_') : 'UNKNOWN';
}

function normaliseVehicle(row) {
    return {
        vehicleId: row.vehicleId ?? row.VehicleID,
        registration: row.registration ?? row.registrationNumber ?? row.RegistrationNumber ?? '',
        make: row.make ?? row.Make ?? '',
        model: row.model ?? row.Model ?? '',
        year: row.modelYear ?? row.year ?? row.Year ?? '',
        status: normaliseStatus(row.availabilityStatus ?? row.status ?? row.Status),
    };
}

function normaliseBooking(row) {
    return {
        bookingId: row.bookingId ?? row.BookingID,
        registration: row.registration ?? row.registrationNumber ?? row.RegistrationNumber ?? '',
        vehicleId: row.vehicleId ?? row.VehicleID,
        purpose: row.purpose ?? row.Purpose ?? '',
        startDate: row.startDateTime ?? row.startDate ?? row.StartDate,
        endDate: row.endDateTime ?? row.endDate ?? row.EndDate,
        status: normaliseStatus(row.bookingStatus ?? row.status ?? row.Status),
    };
}

//require a vehicle, journey purpose and a future booking with the end after the start
function validateBooking({ vehicleId, purpose, startDate, endDate }, now = Date.now()) {
    if (vehicleId === undefined || vehicleId === null || vehicleId === '') {
        return 'Select a vehicle.';
    }

    if (!purpose.trim()) {
        return 'Enter the purpose of your journey.';
    }

    const startTime = new Date(startDate).getTime();
    const endTime = new Date(endDate).getTime();

    if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
        return 'Enter valid start and end dates.';
    }

    if (startTime <= now) {
        return 'The booking must start in the future.';
    }

    if (endTime <= startTime) {
        return 'The end time must be after the start time.';
    }

    return '';
}

//retrieve fleet records and prepare them for the driver vehicle cards
async function fetchFleet() {
    return readList(await api.get(driverEndpoints.fleet), 'vehicles').map(normaliseVehicle);
}

//retrieve and prepare the authenticated driver's booking history
async function fetchMyBookings() {
    return readList(await api.get(driverEndpoints.myBookings), 'bookings').map(normaliseBooking);
}

//validate the booking and convert local input times to UTC before submission
async function submitBooking(booking) {
    const validationError = validateBooking(booking);
    if (validationError) {
        throw new Error(validationError);
    }

    return unwrapData(await api.post(driverEndpoints.createBooking, {
        vehicleId: booking.vehicleId,
        purpose: booking.purpose.trim(),
        startDateTime: new Date(booking.startDate).toISOString(),
        endDateTime: new Date(booking.endDate).toISOString(),
    }));
}

//translate common API failures into messages suitable for portal users
function getErrorMessage(error) {
    if (error.status === 401) return 'Your session has expired. Please log out and sign in again.';
    if (error.status === 403) return 'Your account does not have access to this operation.';
    if (error.status === 404) return 'The requested resource could not be found.';
    if (error.status === 409) return 'This vehicle is no longer available for those dates. Choose another time or vehicle.';

    return error.data?.message || error.message || 'Unable to complete the request. Please try again.';
}

//retrieve all bookings for manager review and include driver display names
async function fetchAllBookings() {
    return readList(await api.get('/bookings'), 'bookings').map((row) => ({
        ...normaliseBooking(row),
        driverName: `${row.driverFirstName || ''} ${row.driverLastName || ''}`.trim() || `Driver ${row.driverId}`,
    }));
}

//validate the review decision and submit booking approval or rejection
async function reviewBooking(bookingId, decision) {
    if (!['approve', 'reject'].includes(decision)) {
        throw new Error('Invalid booking decision.');
    }

    return unwrapData(await api.patch(`/bookings/${bookingId}/${decision}`, {}));
}
export { fetchFleet, fetchMyBookings, submitBooking, validateBooking, getErrorMessage, fetchAllBookings, reviewBooking };