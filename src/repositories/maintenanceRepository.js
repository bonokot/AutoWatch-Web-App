const db = require('../config/database');

async function createMaintenanceRecord(vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus) {
    const [result] = await db.execute(
        `INSERT INTO Maintenance
        (vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus]
    );

    return result.insertId;
}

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

async function deleteMaintenanceRecord(maintenanceId) {
    const [result] = await db.execute(
        `DELETE FROM Maintenance
        WHERE maintenanceId = ?`,
        [maintenanceId]
    );

    return result.affectedRows;
}

module.exports = {createMaintenanceRecord, getAllMaintenanceRecords, getMaintenanceRecordById, updateMaintenanceRecord, deleteMaintenanceRecord};