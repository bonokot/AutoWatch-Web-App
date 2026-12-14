const db = require('../config/database');

//insert a manual trip record and return its generated ID
async function createTrip(vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, endOdometerReading, tripPurpose) {
    const [result] = await db.execute(
        `INSERT INTO Trip 
        (vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, endOdometerReading, tripPurpose)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, endOdometerReading, tripPurpose]
    );

    return result.insertId;
}

//retrieve trips with vehicle details, driver names and calculated distance, newest first
async function getAllTrips() {
    const [rows] = await db.execute(
        `SELECT
        t.tripId, t.vehicleId, v.registrationNumber, v.make, v.model, t.driverId, u.firstName, u.lastName, t.tripPurpose,
        t.startDateTime, t.endDateTime, t.startOdometerReading, t.endOdometerReading,
        (t.endOdometerReading - t.startOdometerReading) AS distanceTravelled
        FROM Trip t
        INNER JOIN Vehicle v
        ON t.vehicleId = v.vehicleId
        INNER JOIN Driver d
        ON t.driverId = d.userId
        INNER JOIN User u
        ON d.userId = u.userId
        ORDER BY t.startDateTime DESC`
    );

    return rows;
}

//retrieve one trip with its vehicle details, driver name and calculated distance
async function getTripById(tripId) {
    const [rows] = await db.execute(
        `SELECT
        t.tripId, t.vehicleId, v.registrationNumber, v.make, v.model, t.driverId, u.firstName, u.lastName, t.tripPurpose,
        t.startDateTime, t.endDateTime, t.startOdometerReading, t.endOdometerReading,
        (t.endOdometerReading - t.startOdometerReading) AS distanceTravelled
        FROM Trip t
        INNER JOIN Vehicle v
        ON t.vehicleId = v.vehicleId
        INNER JOIN Driver d
        ON t.driverId = d.userId
        INNER JOIN User u
        ON d.userId = u.userId
        WHERE t.tripId = ?`,
        [tripId]
    );

    return rows[0];
}

//update the selected trip's details and return the affected row count
async function updateTrip(tripId, vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, endOdometerReading, tripPurpose ) {
    const [result] = await db.execute(
        `UPDATE Trip
        SET vehicleId = ?, driverId = ?, startDateTime = ?, endDateTime = ?, startOdometerReading = ?, endOdometerReading = ?,
        tripPurpose = ?
        WHERE tripId = ?`,
        [vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, endOdometerReading, tripPurpose, tripId]
    );

    return result.affectedRows;
}

//delete the selected trip and return the affected row count
async function deleteTrip(tripId) {
    const [result] = await db.execute(
        `DELETE FROM Trip
        WHERE tripId = ?`,
        [tripId]
    );

    return result.affectedRows;
}

module.exports = {createTrip, getAllTrips, getTripById, updateTrip, deleteTrip};