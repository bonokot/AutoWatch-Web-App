const db = require('../config/database');

//insert the driver's licence details using the caller's transaction connection
async function registerDriver(connection, userId, licenceNumber, licenceType, licenceExpiry) {
    const [result] = await connection.execute(
        `INSERT INTO Driver
        (userId, licenceNumber, licenceType, licenceExpiry)
        VALUES (?, ?, ?, ?)`,
        [userId, licenceNumber, licenceType, licenceExpiry]
    );
    return result.insertId;
}

//join user and driver records to retrieve profile and licence info together
async function getAllDrivers() {
    const [rowsToReturn] = await db.execute(
        `SELECT 
        u.userId, u.firstName, u.lastName, u.email, u.phoneNumber,
        d.licenceNumber, d.licenceType, d.licenceExpiry
        FROM User u 
        INNER JOIN Driver d
        ON u.userId = d.userId`
    );
    
    return rowsToReturn;
}

//retrieve the drivers profile and licence info using the supplied user ID
async function getDriverById(userId) {
    const [rowsToReturn] = await db.execute(
        `SELECT 
        u.userId, u.firstName, u.lastName, u.email, u.phoneNumber,
        d.licenceNumber, d.licenceType, d.licenceExpiry
        FROM User u 
        INNER JOIN Driver d
        ON u.userId = d.userId
        WHERE d.userId = ?`,
        [userId]
    );

    return rowsToReturn[0];
}

//retrieve the driver matching the supplied ID
async function getDriverByLicence(licenceNumber) {
    const [rowsToReturn] = await db.execute(
        `SELECT *
        FROM Driver 
        WHERE licenceNumber = ?`,
        [licenceNumber]
    );

    return rowsToReturn[0];
}

//update the linked user and driver records in a single transaction
async function updateDriver(userId, firstName, lastName, email, phoneNumber, licenceNumber, licenceType, licenceExpiry) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        //update the driver's profile info in the user table
        await connection.execute(
            `UPDATE User
            SET firstName = ?, lastName = ?, email = ?, phoneNumber = ?
            WHERE userId = ?`,
            [firstName, lastName, email, phoneNumber, userId]
        );

        //update the driver's licence info in the driver table using the same transaction
        await connection.execute(
            `UPDATE Driver
            SET licenceNumber = ?, licenceType = ?, licenceExpiry = ?
            WHERE userId = ?`,
            [licenceNumber, licenceType, licenceExpiry, userId]
        );

        await connection.commit();
    }
    catch (error) {
        //Undo update if either operation fails
        await connection.rollback();
        throw error;
    }
    finally {
        //return the database connection to the pool
        connection.release();
    }

}

//delete the driver's user record
async function deleteDriver(userId) {
    const [result] = await db.execute(
        `DELETE FROM User
        WHERE userId = ?`,
        [userId]
    );

    return result.affectedRows;
}

module.exports = {registerDriver, getAllDrivers, getDriverById, getDriverByLicence, updateDriver, deleteDriver};