const db = require('../config/database.js');

//join profile and licence details without exposing the password hash or security version
const publicSelect = `SELECT u.userId, u.firstName, u.lastName, u.email,
    u.phoneNumber, d.licenceNumber, d.licenceType,
    DATE_FORMAT(d.licenceExpiry, '%Y-%m-%d') AS licenceExpiry
    FROM User u JOIN Driver d ON d.userId = u.userId WHERE u.userId = ?`;

//retrieve the driver's account using the supplied connection
async function getAccount(userId, connection = db) {
    const [rows] = await connection.execute(publicSelect, [userId]);
    return rows[0] || null;
}

//run an account update inside a transaction with the User and Driver records locked
async function withAccount(userId, operation) {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        //lock the User record, followed by the Driver record, before applying changes
        const [users] = await connection.execute(
            `SELECT userId, email, userPassword, securityVersion 
            FROM User 
            WHERE userId = ? FOR UPDATE`,
            [userId]
        );

        const [drivers] = await connection.execute(
            `SELECT userId 
            FROM Driver 
            WHERE userId = ? FOR UPDATE`, 
            [userId]
        );

        if (!users[0] || !drivers[0]) {
            throw Object.assign(new Error('Driver account could not be found.'), { statusCode: 404 });
        }

        //run the supplied update and commit its changes only when it succeeds
        const result = await operation(users[0], connection);
        await connection.commit();
        return result;
    } 
    catch (error) {
        try { 
            //attempt rollback while preserving the original error if rollback also fails
            await connection.rollback(); 
        } 
        catch { 
            //preserve the original error 
        }

        //translate duplicate values, locking conflicts and invalid database values into request errors
        if (error.code === 'ER_DUP_ENTRY') {
            throw Object.assign(new Error('That email address or licence number is already in use.'), { statusCode: 409 });
        }
        if (['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(error.code)) {
            throw Object.assign(new Error('The account is being updated. Try again.'), { statusCode: 409 });
        }
        if (['WARN_DATA_TRUNCATED', 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD', 'ER_DATA_TOO_LONG'].includes(error.code)) {
            throw Object.assign(new Error('A value is too long or is not accepted by the database. Check the licence type and field lengths.'), { statusCode: 400 });
        }

        throw error;
    } 
    finally { 
        connection.release(); 
    }
}

//update the driver's contact details and retrieve the updated account
async function updateProfile(connection, userId, values) {
    await connection.execute(
        `UPDATE User 
        SET firstName = ?, lastName = ?, email = ?, phoneNumber = ? 
        WHERE userId = ?`,
        [values.firstName, values.lastName, values.email, values.phoneNumber, userId]);
    return this.getAccount(userId, connection);
}

//update the driver's licence details and retrieve the updated account
async function updateLicence(connection, userId, values) {
    await connection.execute(
        `UPDATE Driver 
        SET licenceNumber = ?, licenceType = ?, licenceExpiry = ? 
        WHERE userId = ?`,
        [values.licenceNumber, values.licenceType, values.licenceExpiry, userId]);
    return this.getAccount(userId, connection);
}

//save the password hash and increment the security version to invalidate existing sessions
async function updatePassword(connection, userId, passwordHash) {
    await connection.execute(
        `UPDATE User 
        SET userPassword = ?, securityVersion = securityVersion + 1 
        WHERE userId = ?`,
        [passwordHash, userId]);
}

module.exports = {getAccount, withAccount, updateProfile, updateLicence, updatePassword};
