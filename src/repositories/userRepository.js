//create a connection to the database
const db = require('../config/database');

//registers a new user with the provided credentials
async function registerUser(firstName, lastName, email, passsword, phoneNumber) {
    const [result] = await db.execute(
        `INSERT INTO User
        (firstName, lastName, email, userPassword, phoneNumber)
        VALUES (?, ?, ?, ?, ?)`,
        [firstName, lastName, email, passsword, phoneNumber]
    );

    return result.insertId;
}

//gets all users in the database
async function getAllUsers() {
    const [rowsToReturn] = await db.execute(
        `SELECT userId, firstName, lastName, email, phoneNumber, createdAt
        FROM User`
    );

    return rowsToReturn;
}

//get a user from the database using their user ID
async function getUserById(userId) {
    const [rowsToReturn] = await db.execute(
        `SELECT userId, firstName, lastName, email, phoneNumber, createdAt
        FROM User
        WHERE userId = ?`,
        [userId]
    ); 

    return rowsToReturn[0];
}

//get a user from the database using their user email address
async function getUserByEmail(email) {
    const [rowsToReturn] = await db.execute(
        `SELECT *
        FROM User
        WHERE email = ?`,
        [email]
    );

    return rowsToReturn[0];
}

//update user info
async function updateUser(userId, firstName, lastName, email, phoneNumber) {
    const[result] = await db.execute(
        `UPDATE User
        SET firstName = ?, lastName = ?, email = ?, phoneNumber = ?
        WHERE userId = ?`,
        [userId, firstName, lastName, email, phoneNumber]
    );

    return result.affectedRows;
}

async function deleteUser(userId) {
    const[result] = await db.execute(
        `DELETE FROM User
        WHERE userId = ?`,
        [userId]
    );

    return result.affectedRows;
}

module.exports = {registerUser, getAllUsers, getUserById, getUserByEmail, updateUser, deleteUser};