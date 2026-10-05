const db = require('../config/database');

async function registerDriver(connection, userId, licenceNumber, licenceType, licenceExpiry) {
    const [result] = await connection.execute(
        `INSERT INTO Driver
        (userId, licenceNumber, licenceType, licenceExpiry)
        VALUES (?, ?, ?, ?)`,
        [userId, licenceNumber, licenceType, licenceExpiry]
    );
    return result.insertId;
}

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

async function getDriverById(userId) {
    //get all details of the driver that matches the user ID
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

async function getDriverByLicence(licenceNumber) {
    //retrieve a driver from the database that matches the given license number
    const [rowsToReturn] = await db.execute(
        `SELECT *
        FROM Driver 
        WHERE licenceNumber = ?`,
        [licenceNumber]
    );

    return rowsToReturn[0];
}

async function updateDriver(userId, firstName, lastName, email, phoneNumber, licenceNumber, licenceType, licenceExpiry) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        //update the fields in the user table
        await connection.execute(
            `UPDATE User
            SET firstName = ?, lastName = ?, email = ?, phoneNumber = ?
            WHERE userId = ?`,
            [firstName, lastName, email, phoneNumber, userId]
        );

        //then use the connection to continue the transaction and update driver-specific fields
        await connection.execute(
            `UPDATE Driver
            SET licenceNumber = ?, licenceType = ?, licenceEcpiry = ?
            WHERE userId = ?`,
            [licenceNumber, licenceType, licenceExpiry, userId]
        );

        //commit the changes
        await connection.commit();
    }
    catch (error) {
        //roll back changes upon failure
        await connection.rollback();
        throw error;
    }
    finally {
        connection.release();
    }

}

async function deleteDriver(userId) {
    //deletes the driver from the user and driver table using cascading delete
    const [result] = await db.execute(
        `DELETE FROM User
        WHERE userId = ?`,
        [userId]
    );

    return result.affectedRows;
}

module.exports = {registerDriver, getAllDrivers, getDriverById, getDriverByLicence, updateDriver, deleteDriver};