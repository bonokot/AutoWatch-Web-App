const managerRepo = require('../repositories/managerRepository');
const userRepo = require('../repositories/userRepository');
const db = require('../config/database');
const bcrypt = require('bcrypt');

async function registerManager(managerData) {
    const {firstName, lastName, email, password, phoneNumber} = managerData;

    if(!firstName || !lastName || !email || !password) {
        throw new Error('Your first name, last name, email, and password are all required fields.');
    }

    const existingUser = await userRepo.getUserByEmail(email);

    if(existingUser) {
        throw new Error('An account with this email already exists.')
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [userResult] = await connection.execute(
            `INSERT INTO User (firstName, lastName, email, userPassword, phoneNumber)
            VALUES (?, ?, ?, ?, ?)`,
            [firstName, lastName, email, hashedPassword, phoneNumber]
        );

        const userId = userResult.insertId;

        await managerRepo.registerManager(connection, userId);

        await connection.commit();

        return userId;
    }
    catch(error) {
        await connection.rollback();
        throw error;
    }
    finally {
        connection.release();
    }
}

async function getAllManagers() {
    return await managerRepo.getAllManagers();
}

async function getManagerById(userId) {
    const manager = await managerRepo.getManagerById(userId);

    if(!manager) {
        throw new Error('The manager does not exist.')
    }

    return manager;
}

async function deleteManager(userId) {
    const manager = await managerRepo.getManagerById(userId);

    if(!manager) {
        throw new Error('The manager does not exist.')
    }

    await managerRepo.deleteManager(userId);
}

module.exports = {registerManager, getAllManagers, getManagerById, deleteManager};