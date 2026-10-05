const db = require('../config/database');

async function registerManager(connection, userId) {
    await connection.execute(
        `INSERT INTO Manager (userId)
        VALUES (?)`,
        [userId]
    );
}

async function getAllManagers() {
    const [rows] = await db.execute(
        `SELECT u.userId, u.firstName, u.lastName, u.email, u.phoneNumber, u.createdAt
        FROM User u
        INNER JOIN Manager m 
        ON u.userId = m.userId`
    );

    return rows;
}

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

async function deleteManager(userId) {
    const [result] = await db.execute(
        `DELETE FROM User
        WHERE userId = ?`,
        [userId]
    );

    return result.affectedRows();
}

module.exports = {registerManager, getAllManagers, getManagerById, deleteManager};