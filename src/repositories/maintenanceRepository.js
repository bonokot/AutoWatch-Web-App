const db = require('../config/database');

//insert a maintenance record and return its generated ID
async function createMaintenanceRecord(vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus) {
    const [result] = await db.execute(
        `INSERT INTO Maintenance
        (vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus]
    );

    return result.insertId;
}

//retrieve maintenance records with vehicle details, ordered by scheduled date descending.
async function getAllMaintenanceRecords() {
    const [rows] = await db.execute(
        `SELECT m.maintenanceId, m.vehicleId, v.registrationNumber, v.make, v.model, m.maintenanceType, 
        m.maintenanceStatus, m.scheduledDate, m.completedDate, m.odometerReading, m.cost, m.description
        FROM Maintenance m
        INNER JOIN Vehicle v
        ON m.vehicleId = v.vehicleId
        ORDER BY m.scheduledDate DESC`
    );

    return rows;
}

//retrieve one maintenance record with its associated vehicle details
async function getMaintenanceRecordById(maintenanceId) {
    const [rows] = await db.execute(
        `SELECT m.maintenanceId, m.vehicleId, v.registrationNumber, v.make, v.model, m.maintenanceType, 
        m.maintenanceStatus, m.scheduledDate, m.completedDate, m.odometerReading, m.cost, m.description
        FROM Maintenance m
        INNER JOIN Vehicle v
        ON m.vehicleId = v.vehicleId
        WHERE m.maintenanceId = ?`,
        [maintenanceId]
    );

    return rows[0];
}

//update the selected maintenance record and return the affected row count
async function updateMaintenanceRecord(maintenanceId, vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus) {
    const [result] = await db.execute(
        `UPDATE Maintenance
        SET vehicleId = ?, maintenanceType = ?, scheduledDate = ?, completedDate = ?, odometerReading = ?, 
        cost = ?, description = ?, maintenanceStatus = ?
        WHERE maintenanceId = ?`,
        [vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus, maintenanceId]
    );

    return result.affectedRows;
}

//delete the selected maintenance record and return the affected row count
async function deleteMaintenanceRecord(maintenanceId) {
    const [result] = await db.execute(
        `DELETE FROM Maintenance
        WHERE maintenanceId = ?`,
        [maintenanceId]
    );

    return result.affectedRows;
}

module.exports = {createMaintenanceRecord, getAllMaintenanceRecords, getMaintenanceRecordById, updateMaintenanceRecord, deleteMaintenanceRecord};