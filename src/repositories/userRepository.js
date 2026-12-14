//import the database connection pool
const db = require('../config/database');

//Insert a new user with the provided credentials
async function registerUser(firstName, lastName, email, password, phoneNumber) {
    const [result] = await db.execute(
        `INSERT INTO User
        (firstName, lastName, email, userPassword, phoneNumber)
        VALUES (?, ?, ?, ?, ?)`,
        [firstName, lastName, email, password, phoneNumber]
    );

    //return the new user ID
    return result.insertId;
}

//retrieve all users from the database, exluding their password hashes
async function getAllUsers() {
    const [rowsToReturn] = await db.execute(
        `SELECT userId, firstName, lastName, email, phoneNumber, createdAt
        FROM User`
    );

    return rowsToReturn;
}

//retrieve a user from the database using their user ID, but excluding their password
async function getUserById(userId) {
    const [rowsToReturn] = await db.execute(
        `SELECT userId, firstName, lastName, email, phoneNumber, createdAt
        FROM User
        WHERE userId = ?`,
        [userId]
    ); 

    return rowsToReturn[0];
}

//retrieve a user from the database using their user email address, again omitting their password
async function getUserByEmail(email) {
    const [rowsToReturn] = await db.execute(
        `SELECT *
        FROM User
        WHERE email = ?`,
        [email]
    );

    return rowsToReturn[0];
}

//update the user's profile and return the number of affected rows
async function updateUser(userId, firstName, lastName, email, phoneNumber) {
    const[result] = await db.execute(
        `UPDATE User
        SET firstName = ?, lastName = ?, email = ?, phoneNumber = ?
        WHERE userId = ?`,
        [userId, firstName, lastName, email, phoneNumber]
    );

    return result.affectedRows;
}

//delete the user matching the supplied ID and return the number of rows affected
async function deleteUser(userId) {
    const[result] = await db.execute(
        `DELETE FROM User
        WHERE userId = ?`,
        [userId]
    );

    return result.affectedRows;
}

module.exports = {registerUser, getAllUsers, getUserById, getUserByEmail, updateUser, deleteUser};