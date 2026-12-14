const db = require('../config/database');

//insert a new vehicle record and return its ID
async function registerVehicle(registrationNumber, make, model, modelYear, availabilityStatus) {
    const [result] = await db.execute(
        `INSERT INTO Vehicle (registrationNumber, make, model, modelYear, availabilityStatus)
        VALUES (?, ?, ?, ?, ?)`,
        [registrationNumber, make, model, modelYear, availabilityStatus]
    );

    return result.insertId;
}

//retrieve all vehicles with the stored availabiltiy statuses
async function getAllVehicles() {
    const [rows] = await db.execute(
        `SELECT vehicleId, registrationNumber, make, model, modelYear, availabilityStatus, createdAt
        FROM Vehicle`
    );

    return rows;
}

//retrive a specific vehicle that matches the supplied ID
async function getVehicleById(vehicleId) {
    const [rows] = await db.execute(
        `SELECT vehicleId, registrationNumber, make, model, modelYear, availabilityStatus, createdAt
        FROM Vehicle
        WHERE vehicleId = ?`,
        [vehicleId]
    );

    return rows[0];
}

//retrieve a specific vehicle that matches that supplied registration number
async function getVehicleByRegNum(registrationNumber) {
    const [rows] = await db.execute(
        `SELECT vehicleId, registrationNumber, make, model, modelYear, availabilityStatus, createdAt
        FROM Vehicle
        WHERE registrationNumber = ?`,
        [registrationNumber]
    );

    return rows[0];
}

//update the details of the selected vehicle and return the number of affected rows
async function updateVehicleDetails(vehicleId, registrationNumber, make, model, modelYear, availabilityStatus) { 
    const [result] = await db.execute(
        `UPDATE Vehicle
        SET registrationNumber = ?, make = ?, model = ?, modelYear = ?, availabilityStatus = ?
        WHERE vehicleId = ?`,
        [registrationNumber, make, model, modelYear, availabilityStatus, vehicleId]
    );

    return result.affectedRows;
}

//delete the vehicle matching the supplied ID and return the affected rows
async function deleteVehicle(vehicleId) {
    const [result] = await db.execute(
        `DELETE FROM Vehicle
        WHERE vehicleId = ?`,
        [vehicleId]
    );

    return result.affectedRows;
}

module.exports = {registerVehicle, getAllVehicles, getVehicleById, getVehicleByRegNum, updateVehicleDetails, deleteVehicle};