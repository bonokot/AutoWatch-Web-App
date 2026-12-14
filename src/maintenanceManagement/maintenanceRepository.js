const db = require('../config/database');

//define a shared maintenance query with vehicle details
const recordSelect = `
    SELECT m.maintenanceId, m.vehicleId, v.registrationNumber, v.make, v.model,
        m.maintenanceType, m.maintenanceStatus,
        DATE_FORMAT(m.scheduledDate, '%Y-%m-%d') AS scheduledDate,
        DATE_FORMAT(m.completedDate, '%Y-%m-%d') AS completedDate,
        m.odometerReading, m.cost, m.description
    FROM Maintenance m
    INNER JOIN Vehicle v ON v.vehicleId = m.vehicleId`;

//retrieve maintenance records by scheduled date, with newer record IDs first on equal dates
async function getAllRecords() {
    const [rows] = await db.execute(
        `${recordSelect}
        ORDER BY m.scheduledDate DESC, m.maintenanceId DESC`
    );

    return rows;
}

//retrieve one record using the supplied connection or the shared database pool
async function getRecordById(maintenanceId, connection = db) {
    const [rows] = await connection.execute(
        `${recordSelect} 
        WHERE m.maintenanceId = ?`, 
        [maintenanceId]
    );

    return rows[0] || null;
}

//retrieve and lock the vehicle's current and previous maintenance availability statuses
async function getVehicle(vehicleId, connection) {
    const [rows] = await connection.execute(
        `SELECT vehicleId, availabilityStatus, maintenancePreviousStatus
        FROM Vehicle 
        WHERE vehicleId = ? FOR UPDATE`, 
        [vehicleId]
    );

    return rows[0] || null;
}

//update vehicle availability according to due scheduled work and work already in progress
async function syncAvailability(vehicle, today, connection) {
    //lock relevant maintenance records after the vehicle to read current values during concurrent updates
    const [dueRecords] = await connection.execute(
        `SELECT maintenanceId 
        FROM Maintenance 
        WHERE vehicleId = ? AND (
            maintenanceStatus = 'In Progress' OR
            (maintenanceStatus = 'Scheduled' AND scheduledDate <= ?)
        ) FOR UPDATE`, 
         [vehicle.vehicleId, today]
        );

    if (dueRecords.length) {
        //preserve vehicles already marked Inactive or Maintenance
        if (['Inactive', 'Maintenance'].includes(vehicle.availabilityStatus)) return;

        //remember the previous availability status and mark the vehicle as Maintenance
        await connection.execute(
            `UPDATE Vehicle 
            SET maintenancePreviousStatus = COALESCE(maintenancePreviousStatus, availabilityStatus),
            availabilityStatus = 'Maintenance'
            WHERE vehicleId = ?`, 
            [vehicle.vehicleId]
        );
    } else if (vehicle.maintenancePreviousStatus !== null) {
        //restore maintenance-managed availability when no blocking jobs remain
        await connection.execute(
            `UPDATE Vehicle 
            SET availabilityStatus = CASE WHEN availabilityStatus = 'Maintenance'
            THEN maintenancePreviousStatus ELSE availabilityStatus END,
            maintenancePreviousStatus = NULL
            WHERE vehicleId = ?`, 
            [vehicle.vehicleId]
        );
    }
}

//find vehicles with blocking maintenance or a previous status awaiting restoration
async function getReconciliationIds(today) {
    const [rows] = await db.execute(`
        SELECT v.vehicleId FROM Vehicle v
        WHERE v.maintenancePreviousStatus IS NOT NULL OR EXISTS (
            SELECT 1 FROM Maintenance m WHERE m.vehicleId = v.vehicleId AND (
                m.maintenanceStatus = 'In Progress' OR
                (m.maintenanceStatus = 'Scheduled' AND m.scheduledDate <= ?)
            )
        ) ORDER BY v.vehicleId`, [today]);

    return rows.map((row) => row.vehicleId);
}

//lock the selected maintenance record before changing or deleting it
async function lockRecord(maintenanceId, connection) {
    const [rows] = await connection.execute(
        `SELECT maintenanceId, vehicleId, maintenanceStatus
        FROM Maintenance 
        WHERE maintenanceId = ? FOR UPDATE`, [maintenanceId]);

    return rows[0] || null;
}

//run an operation with commit on success, rollback on failure and connection cleanup
async function withTransaction(operation) {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const result = await operation(connection);
        await connection.commit();
        return result;
    } catch (error) {
        try { 
            await connection.rollback(); 
        } 
        catch { 
            //preserve the original error
        }
        throw error;
    } finally {
        connection.release();
    }
}

//insert the maintenance record and retrieve its saved details within the transaction
async function createRecord(record, connection) {
    const [result] = await connection.execute(`
        INSERT INTO Maintenance
            (vehicleId, maintenanceType, scheduledDate, completedDate,
                odometerReading, cost, description, maintenanceStatus)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
        record.vehicleId, record.maintenanceType, record.scheduledDate,
        record.completedDate, record.odometerReading, record.cost,
        record.description, record.maintenanceStatus,
    ]);

    return getRecordById(result.insertId, connection);
}

//update the maintenance record and retrieve its saved details within the transaction
async function updateRecord(maintenanceId, record, connection) {
    await connection.execute(`
        UPDATE Maintenance 
        SET vehicleId = ?, maintenanceType = ?,
        scheduledDate = ?, completedDate = ?, odometerReading = ?,
        cost = ?, description = ?, maintenanceStatus = ?
        WHERE maintenanceId = ?`, [
        record.vehicleId, record.maintenanceType, record.scheduledDate,
        record.completedDate, record.odometerReading, record.cost,
        record.description, record.maintenanceStatus, maintenanceId,
    ]);

    return getRecordById(maintenanceId, connection);
}

//delete the maintenance record using the current transaction connection
async function deleteRecord(maintenanceId, connection) {
    await connection.execute(
        `DELETE FROM Maintenance 
        WHERE maintenanceId = ?`, 
        [maintenanceId]
    );
}

module.exports = {getAllRecords, getRecordById, getVehicle, syncAvailability, getReconciliationIds, lockRecord, 
    withTransaction, createRecord, updateRecord, deleteRecord
};