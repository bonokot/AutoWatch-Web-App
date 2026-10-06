const db = require('../config/database');

async function registerVehicle(registrationNumber, make, model, modelYear, availabilityStatus) {
    //register a new vehicle on the system
    const [result] = await db.execute(
        `INSERT INTO Vehicle (registrationNumber, make, model, modelYear, availabilityStatus)
        VALUES (?, ?, ?, ?, ?)`,
        [registrationNumber, make, model, modelYear, availabilityStatus]
    );

    return result.insertId;
}

async function getAllVehicles() {
    //get all stored vehicles from the database
    const [rows] = await db.execute(
        `SELECT vehicleId, registrationNumber, make, model, modelYear, availabilityStatus, createdAt
        FROM Vehicle`
    );

    return rows;
}

async function getVehicleById(vehicleId) {
    //get details for a specific vehicle using its ID
    const [rows] = await db.execute(
        `SELECT vehicleId, registrationNumber, make, model, modelYear, availabilityStatus, createdAt
        FROM Vehicle
        WHERE vehicleId = ?`,
        [vehicleId]
    );

    return rows[0];
}

async function getVehicleByRegNum(registrationNumber) {
    //get details for a specific vehicle using its registration number
    const [rows] = await db.execute(
        `SELECT vehicleId, registrationNumber, make, model, modelYear, availabilityStatus, createdAt
        FROM Vehicle
        WHERE registrationNumber = ?`,
        [registrationNumber]
    );

    return rows[0];
}

async function updateVehicleDetails(vehicleId, registrationNumber, make, model, modelYear, availabilityStatus) {
    //update the information pertaining to a specific vehicle 
    const [result] = await db.execute(
        `UPDATE Vehicle
        SET registrationNumber = ?, make = ?, model = ?, modelYear = ?, availabilityStatus = ?
        WHERE vehicleId = ?`,
        [registrationNumber, make, model, modelYear, availabilityStatus, vehicleId]
    );

    return result.affectedRows;
}

async function deleteVehicle(vehicleId) {
    //delete a vehicle from the database
    const [result] = await db.execute(
        `DELETE FROM Vehicle
        WHERE vehicleId = ?`,
        [vehicleId]
    );

    return result.affectedRows;
}

module.exports = {registerVehicle, getAllVehicles, getVehicleById, getVehicleByRegNum, updateVehicleDetails, deleteVehicle};