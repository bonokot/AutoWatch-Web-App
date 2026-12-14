const db = require('../config/database');

//define shared booking columns and return database dates as local date-time strings
const bookingFields = `vb.bookingId, vb.vehicleId, vb.driverId, vb.purpose, vb.bookingStatus,
    vb.reviewedBy, vb.reviewedAt, vb.createdAt,
    DATE_FORMAT(vb.startDateTime, '%Y-%m-%d %H:%i:%s') AS startDateTime,
    DATE_FORMAT(vb.endDateTime, '%Y-%m-%d %H:%i:%s') AS endDateTime`;

//join booking records with vehicle, driver and optional reviewer details
const bookingDetails = `SELECT ${bookingFields}, v.registrationNumber, v.make, v.model,
    u.firstName AS driverFirstName, u.lastName AS driverLastName,
    reviewer.firstName AS reviewerFirstName, reviewer.lastName AS reviewerLastName
    FROM VehicleBooking vb
    JOIN Vehicle v ON vb.vehicleId = v.vehicleId
    JOIN Driver d ON vb.driverId = d.userId
    JOIN User u ON d.userId = u.userId
    LEFT JOIN User reviewer ON vb.reviewedBy = reviewer.userId`;

//retrieve the vehicle's ID and stored availability status
async function getVehicle(vehicleId) {
    const [rows] = await db.execute(
        `SELECT vehicleId, availabilityStatus 
        FROM Vehicle 
        WHERE vehicleId = ?`,
        [vehicleId]
    );

    return rows[0] || null;
}

//check whether the supplied user ID belongs to a driver
async function getDriver(driverId) {
    const [rows] = await db.execute(
        `SELECT userId 
        FROM Driver 
        WHERE userId = ?`, 
        [driverId]);

    return rows[0] || null;
}

//retrieve one detailed booking using the supplied connection or the shared pool
async function getBooking(bookingId, connection = db) {
    const [rows] = await connection.execute(
        `${bookingDetails} 
        WHERE vb.bookingId = ?`, 
        [bookingId]);

    return rows[0] || null;
}

//retrieve all detailed bookings with the newest requests first
async function getAllBookings() {
    const [rows] = await db.execute(
        `${bookingDetails} 
        ORDER BY vb.createdAt DESC`);

    return rows;
}

//retrieve the selected driver's bookings with the newest requests first
async function getDriverBookings(driverId) {
    const [rows] = await db.execute(
        `${bookingDetails} 
        WHERE vb.driverId = ? 
        ORDER BY vb.createdAt DESC`, 
        [driverId]);

    return rows;
}

//insert a booking with Pending status and retrieve its complete details
async function createBooking(booking) {
    const [result] = await db.execute(
        `INSERT INTO VehicleBooking 
        (vehicleId, driverId, startDateTime, endDateTime, purpose, bookingStatus)
        VALUES (?, ?, ?, ?, ?, 'Pending')`,
        [booking.vehicleId, booking.driverId, booking.startDateTime, booking.endDateTime, booking.purpose],
    );

    return getBooking(result.insertId);
}

//find overlapping approved bookings involving the same vehicle or drivers
async function getConflictingBookings(booking, connection = db) {
    //allow consecutive bookings when one ends exactly as the next begins
    const [rows] = await connection.execute(
        `SELECT bookingId, vehicleId, driverId FROM VehicleBooking
            WHERE bookingStatus = 'Approved' AND bookingId <> ?
            AND startDateTime < ? AND endDateTime > ? AND (vehicleId = ? OR driverId = ?)`,
        [booking.bookingId || 0, booking.endDateTime, booking.startDateTime, booking.vehicleId, booking.driverId],
    );

    return rows;
}

//run a booking operation inside a transaction with the relevant records locked
async function withLockedBooking(bookingId, operation) {
    const hint = await getBooking(bookingId);

    if (!hint) return operation(null, null, null);

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        //lock the vehicle, driver and booking in that order to coordinate competing changes
        const [vehicles] = await connection.execute(
            `SELECT vehicleId, availabilityStatus 
            FROM Vehicle 
            WHERE vehicleId = ? FOR UPDATE`, 
            [hint.vehicleId]
        );

        await connection.execute(`SELECT userId 
            FROM Driver 
            WHERE userId = ? FOR UPDATE`, 
            [hint.driverId]
        );

        const [rows] = await connection.execute(
            `SELECT ${bookingFields} 
            FROM VehicleBooking vb 
            WHERE vb.bookingId = ? FOR UPDATE`, 
            [bookingId]
        );

        const booking = rows[0] || null;

        //reject the operation if the booking's vehicle or driver changed before locking
        if (booking && (booking.vehicleId !== hint.vehicleId || booking.driverId !== hint.driverId)) {
            const error = new Error('The booking changed. Refresh and try again.');
            error.status_code = 409;
            throw error;
        }

        //run the supplied operation and commit its changes only when it succeeds
        const result = await operation(booking, vehicles[0] || null, connection);
        await connection.commit();

        return result;
    } catch (error) {
        //undo transaction changes if the operation fails
        await connection.rollback();
        throw error;
    } finally { 
        connection.release(); 
    }
}

//save the review decision, manager ID and review time, then retrieve the updated booking
async function reviewBooking(bookingId, managerId, status, connection) {
    await connection.execute(
        `UPDATE VehicleBooking 
        SET bookingStatus = ?, reviewedBy = ?, reviewedAt = CURRENT_TIMESTAMP
        WHERE bookingId = ?`, 
        [status, managerId, bookingId]
    );

    return getBooking(bookingId, connection);
}

//change the booking status and retrieve the updated booking within the transaction
async function updateStatus(bookingId, status, connection) {
    await connection.execute(`UPDATE VehicleBooking 
        SET bookingStatus = ? 
        WHERE bookingId = ?`, 
        [status, bookingId]
    );

    return getBooking(bookingId, connection);
}

module.exports = {
    getVehicle,
    getDriver,
    getBooking,
    getAllBookings,
    getDriverBookings,
    createBooking,
    getConflictingBookings,
    withLockedBooking,
    reviewBooking,
    updateStatus
};