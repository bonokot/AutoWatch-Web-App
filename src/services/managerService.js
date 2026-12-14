const managerRepo = require('../repositories/managerRepository');
const userRepo = require('../repositories/userRepository');
const db = require('../config/database');
const bcrypt = require('bcrypt');

//validate registration details and create linked user and manager records
async function registerManager(managerData) {
    const {firstName, lastName, email, password, phoneNumber} = managerData;

    //ensure all required fields are present
    if(!firstName || !lastName || !email || !password) {
        throw new Error('Your first name, last name, email, and password are all required fields.');
    }

    //check that the email doesn't already belong to an existing account
    const existingUser = await userRepo.getUserByEmail(email);

    if(existingUser) {
        throw new Error('An account with this email already exists.')
    }

    //hash the password before storing the new account
    const hashedPassword = await bcrypt.hash(password, 10);

    const connection = await db.getConnection();

    try {
        //create both records innone trnasaction so that the either succeed or fail together
        await connection.beginTransaction();

        const [userResult] = await connection.execute(
            `INSERT INTO User (firstName, lastName, email, userPassword, phoneNumber)
            VALUES (?, ?, ?, ?, ?)`,
            [firstName, lastName, email, hashedPassword, phoneNumber]
        );

        const userId = userResult.insertId;

        //link the new user to the manager table
        await managerRepo.registerManager(connection, userId);

        await connection.commit();

        return userId;
    }
    catch(error) {
        //undo changes should either opration fail
        await connection.rollback();
        throw error;
    }
    finally {
        //return the database connection to the shared pool
        connection.release();
    }
}

//retrieve all managers accounts from the datavse
async function getAllManagers() {
    return await managerRepo.getAllManagers();
}

//retrieve a manager using the supplied ID
async function getManagerById(userId) {
    const manager = await managerRepo.getManagerById(userId);

    //reject the request if the manager doesn't exist
    if(!manager) {
        throw new Error('The manager does not exist.')
    }

    return manager;
}

//delete a manager account using the supplied ID
async function deleteManager(userId) {
    const manager = await managerRepo.getManagerById(userId);
    //check that the manager exists before deleting.
    if(!manager) {
        throw new Error('The manager does not exist.')
    }

    await managerRepo.deleteManager(userId);
}

module.exports = {registerManager, getAllManagers, getManagerById, deleteManager};