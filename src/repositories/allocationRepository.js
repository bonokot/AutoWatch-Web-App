const { all } = require('../app');
const db = require('../config/database');

async function createAllocation(vehicleId, driverId, startDate, endDate) {
    //allocate a driver to a vehicle for specified dates
    const [result] = await db.execute(
        `INSERT INTO VehicleAllocation (vehicleId, driverId, startDate, endDate)
        VALUES (?, ?, ?, ?)`,
        [vehicleId, driverId, startDate, endDate]
    );

    return result.insertId;
}

async function getAllAllocations() {
    /*Get information for all vehicle allocations,
    using a join statement to display other useful info such as the driver's name and the car's make and model
    */
    const [rows] = await db.execute(
        `SELECT va.allocationId, va.vehicleId, va.driverId, u.firstName, u.lastName, va.startDate, va.endDate,
        v.registrationNumber, v.make, v.model
        FROM VehicleAllocation va
        INNER JOIN Vehicle v
        ON va.vehicleId = v.vehicleId
        INNER JOIN Driver d
        ON va.driverId = d.userId
        INNER JOIN User u
        ON d.userId = u.userId`
    );

    return rows;
}

async function getAllocationById(allocationId) {
    //Get information for a specific allocation using its ID
    const [rows] = await db.execute(
        `SELECT va.allocationId, va.vehicleId, va.driverId, u.firstName, u.lastName, va.startDate, va.endDate,
        v.registrationNumber, v.make, v.model
        FROM VehicleAllocation va
        INNER JOIN Vehicle v
        ON va.vehicleId = v.vehicleId
        INNER JOIN Driver d
        ON va.driverId = d.userId
        INNER JOIN User u
        ON d.userId = u.userId
        WHERE va.allocationId = ?`,
        [allocationId]
    );

    return rows[0];
}

async function updateAllocation(allocationId, vehicleId, driverId, startDate, endDate) {
    //Update the details of a vehicle allocation
    const [result] = await db.execute(
        `UPDATE VehicleAllocation
        SET vehicleId = ?, driverId = ?, startDate = ?, endDate = ?
        WHERE allocationId = ?`,
        [vehicleId, driverId, startDate, endDate, allocationId]
    )

    return result.affectedRows;
}

async function deleteAllocation(allocationId) {
    //delete a vehicle allocation
    const [result] = await db.execute(
        `DELETE FROM VehicleAllocation
        WHERE allocationId = ?`,
        [allocationId]
    );

    return result.affectedRows;
}

async function getActiveAllocationByVehicle(vehicleId) {
    const [rows] = await db.execute(
        `SELECT *
        FROM VehicleAllocation
        WHERE vehicleId = ?`,
        [vehicleId]
    );

    return rows[0];
}

async function getActiveAllocationByDriver(driverId) {
    const [rows] = await db.execute(
        `SELECT *
        FROM VehicleAllocation
        WHERE driverId = ?`
    );

    return rows[0];
}

module.exports = {createAllocation, getAllAllocations, getAllocationById, updateAllocation, deleteAllocation, getActiveAllocationByDriver, getActiveAllocationByVehicle};