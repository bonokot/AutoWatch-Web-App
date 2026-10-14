const db = require('../config/database');

async function createBooking(booking) {
    const [result] = await db.execute(
        `INSERT INTO VehicleBooking
        (vehicleId, driverId, startDateTime, endDateTime, purpose)
        VALUES (?, ?, ?, ?, ?)`,
        [booking.vehicleId, booking.driverId, booking.startDateTime, booking.endDateTime, booking.purpose]
    );

    return this.getBookingById(result.insertId);
}

async function getAllBookings() {
    const [rows] = await db.execute(
        `SELECT
        vb.*,
        v.registrationNumber,
        v.make,
        v.model,
        u.firstName AS driverFirstName,
        u.lastName AS driverLastName,
        reviewer.firstName AS reviewerFirstName,
        reviewer.lastName AS reviewerLastName
        FROM VehicleBooking vb
        JOIN Vehicle v 
        ON vb.vehicleId = v.vehicleId
        JOIN Driver d 
        ON vb.driverId = d.userId
        JOIN User u 
        ON d.userId = u.userId
        LEFT JOIN Manager m
        ON vb.reviewedBy = m.userId
        LEFT JOIN User reviewer
        ON m.userId = reviewer.userId
        ORDER BY vb.createdAt DESC`
    );

    return rows;
}

async function getBookingById(bookingId) {
    const [rows] = await db.execute(
        `SELECT
        vb.*,
        v.registrationNumber,
        v.make,
        v.model,
        u.firstName AS driverFirstName,
        u.lastName AS driverLastName,
        reviewer.firstName AS reviewerFirstName,
        reviewer.lastName AS reviewerLastName
        FROM VehicleBooking vb
        JOIN Vehicle v 
        ON vb.vehicleId = v.vehicleId
        JOIN Driver d 
        ON vb.driverId = d.userId
        JOIN User u 
        ON d.userId = u.userId
        LEFT JOIN Manager m
        ON vb.reviewedBy = m.userId
        LEFT JOIN User reviewer
        ON m.userId = reviewer.userId
        WHERE vb.bookingId = ?`,
        [bookingId]
    );

    return rows[0] || null;
}

async function getBookingByDriver(driverId) {
    const [rows] = await db.execute(
        `SELECT
        vb.*,
        v.registrationNumber,
        v.make,
        v.model
        FROM VehicleBooking vb
        JOIN Vehicle v
        ON vb.vehicleId = v.vehicleId
        WHERE vb.driverId = ?
        ORDER BY vb.createdAt DESC`,
        [driverId]
    );

    return rows;
}

async function getVehicle(vehicleId) {
    const [rows] = await db.execute(
        `SELECT vehicleId, availabilityStatus
        FROM Vehicle
        WHERE vehicleId = ?`,
        [vehicleId]
    );

    return rows[0] || null;
}

async function getDriver(driverId) {
    const [rows] = await db.execute(
        `SELECT userId
        FROM Driver
        WHERE userId = ?`,
        [driverId]
    );

    return rows[0] || null;
}

async function getConflictingBookings(booking) {
    const [rows] = await db.execute(
        `SELECT bookingId, vehicleId, driverId
        FROM VehicleBooking
        WHERE bookingStatus = 'Approved'
        AND bookingId <> ?
        AND startDateTime < ?
        AND endDateTime > ?
        AND (vehicleId = ? OR driverId = ?)`,
        [booking.bookingId, booking.startDateTime, booking.endDateTime, booking.vehicleId, booking.driverId]
    );

    return rows;
}

async function reviewBooking(bookingId, managerId, bookingStatus) {
    await db.execute(
        `UPDATE VehicleBooking
        SET bookingStatus = ?,
        reviewedBy = ?,
        reviewedAt = CURRENT_TIMESTAMP
        WHERE bookingId = ?`,
        [bookingStatus, managerId, bookingId]
    );

    return this.getBookingById(bookingId);
}

async function updateStatus(bookingId, bookingStatus) {
    await db.execute(
        `UPDATE VehicleBooking
        SET bookingStatus = ?
        WHERE bookingId = ?`,
        [bookingStatus, bookingId]
    );

    return this.getBookingById(bookingId);
}

module.exports = {createBooking, getAllBookings, getBookingById, getBookingByDriver, getVehicle, getDriver, getConflictingBookings, reviewBooking, updateStatus};