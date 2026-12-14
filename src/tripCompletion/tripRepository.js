const db = require('../config/database');

//define a shared trip query with vehicle details, local date strings and calculated distance
const tripSelect = `
    SELECT
        t.tripId,
        t.bookingId,
        t.vehicleId,
        t.driverId,
        t.tripPurpose,
        t.startOdometerReading,
        t.endOdometerReading,
        DATE_FORMAT(
            t.startDateTime, '%Y-%m-%d %H:%i:%s'
        ) AS startDateTime,
        DATE_FORMAT(
            t.endDateTime, '%Y-%m-%d %H:%i:%s'
        ) AS endDateTime,
        v.registrationNumber,
        v.make,
        v.model,
        (
            t.endOdometerReading - t.startOdometerReading
        ) AS distanceTravelled
    FROM Trip t
    JOIN Vehicle v ON v.vehicleId = t.vehicleId
`;

//create a database operation error carrying an HTTP response status
function repositoryError(message, statusCode) {
    return Object.assign(new Error(message), { statusCode });
}

//retrieve the driver's trips with the most recent journeys first
async function getMyTrips(userId) {
    const [rows] = await db.execute(
        `${tripSelect}
            WHERE t.driverId = ?
            ORDER BY t.startDateTime DESC`,
        [userId]
    );

    return rows;
}

//retrieve one trip using the supplied transaction connection or the shared pool
async function getTrip(tripId, connection = db) {
    const [rows] = await connection.execute(
        `${tripSelect} WHERE t.tripId = ?`,
        [tripId]
    );

    return rows[0] || null;
}

//run trip completion inside a transaction that locks the booking and related resources
async function withLockedBooking(bookingId, operation) {
    const [hints] = await db.execute(
        `SELECT vehicleId, driverId
            FROM VehicleBooking
            WHERE bookingId = ?`,
        [bookingId]
    );

    const hint = hints[0];

    if (!hint) {
        throw repositoryError('Booking could not be found.', 404);
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        //lock the vehicle, driver and booking in the same order used by booking reviews
        await connection.execute(
            `SELECT vehicleId
                FROM Vehicle
                WHERE vehicleId = ?
                FOR UPDATE`,
            [hint.vehicleId]
        );

        await connection.execute(
            `SELECT userId
                FROM Driver
                WHERE userId = ?
                FOR UPDATE`,
            [hint.driverId]
        );

        const [bookings] = await connection.execute(
            `SELECT
                bookingId,
                vehicleId,
                driverId,
                purpose,
                bookingStatus,
                DATE_FORMAT(
                    startDateTime, '%Y-%m-%d %H:%i:%s'
                ) AS startDateTime
                FROM VehicleBooking
                WHERE bookingId = ?
                FOR UPDATE`,
            [bookingId]
        );

        const booking = bookings[0];

        if (!booking || booking.vehicleId !== hint.vehicleId || booking.driverId !== hint.driverId) {
            throw repositoryError('The booking changed. Refresh and try again.', 409);
        }

        //check whether a trip has already been recorded for this booking
        const [existingTrips] = await connection.execute(
            'SELECT tripId FROM Trip WHERE bookingId = ?',
            [bookingId]
        );

        //run the supplied completion operation and commit its changes on success
        const result = await operation(
            booking,
            existingTrips[0] || null,
            connection
        );

        await connection.commit();

        return result;
    } catch (error) {
        try {
            await connection.rollback();
        } catch {
            //preserve the original error if rollback fails.
        }

        //translate duplicate records and database locking conflicts into request error messages
        if (error.code === 'ER_DUP_ENTRY') {
            throw repositoryError('A trip has already been recorded for this booking.', 409);
        }

        if (['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(error.code)) {
            throw repositoryError('The booking is being updated. Refresh and try again.', 409);
        }

        throw error;
    } finally {
        connection.release();
    }
}

//insert the booking-linked trip and mark its booking Completed in the same transaction
async function insertTrip(connection, booking, trip) {
    const [result] = await connection.execute(
        `INSERT INTO Trip (
            bookingId,
            vehicleId,
            driverId,
            startDateTime,
            endDateTime,
            startOdometerReading,
            endOdometerReading,
            tripPurpose
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            booking.bookingId,
            booking.vehicleId,
            booking.driverId,
            trip.startDateTime,
            trip.endDateTime,
            trip.startOdometer,
            trip.endOdometer,
            trip.purpose
        ]
    );

    //complete the booking only if its status is still approved
    const [updateResult] = await connection.execute(
        `UPDATE VehicleBooking
            SET bookingStatus = 'Completed'
            WHERE bookingId = ?
            AND bookingStatus = 'Approved'`,
        [booking.bookingId]
    );

    if (updateResult.affectedRows !== 1) {
        throw repositoryError('The booking is no longer approved.', 409);
    }

    return getTrip(result.insertId, connection);
}

module.exports = {getMyTrips, getTrip, withLockedBooking, insertTrip};