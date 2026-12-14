const db = require('../config/database');

//insert the user into the manager table using the caller's transaction connection
async function registerManager(connection, userId) {
    await connection.execute(
        `INSERT INTO Manager (userId)
        VALUES (?)`,
        [userId]
    );
}

//retrieve all managers by joining the user and manager tables
async function getAllManagers() {
    const [rows] = await db.execute(
        `SELECT u.userId, u.firstName, u.lastName, u.email, u.phoneNumber, u.createdAt
        FROM User u
        INNER JOIN Manager m 
        ON u.userId = m.userId`
    );

    return rows;
}

//retrieve the manager profile matching the supplied ID
async function getManagerById(userId) {
    const [rows] = await db.execute(
        `SELECT u.userId, u.firstName, u.lastName, u.email, u.phoneNumber, u.createdAt
        FROM User u
        Inner JOIN Manager m
        ON u.userId = m.userId
        WHERE m.userId = ?`,
        [userId]
    );

    return rows[0];
}

//delete the manager's user record and return the affected rows
async function deleteManager(userId) {
    const [result] = await db.execute(
        `DELETE FROM User
        WHERE userId = ?`,
        [userId]
    );

    return result.affectedRows;
}

module.exports = {registerManager, getAllManagers, getManagerById, deleteManager};