const db = require('../config/database');
const userRepo = require('../repositories/userRepository');
const driverRepo = require('../repositories/driverRepository');
const bcrypt = require('bcrypt');

async function registerDriver(driverData) {
    const {firstName, lastName, email, password, phoneNumber, licenceNumber, licenceType, licenceExpiry} = driverData;

    //check that all required fields are completed
    if(!firstName || !lastName || !email || !password || !licenceNumber || !licenceType || !licenceExpiry) {
        throw new Error('All the required fields must be filled in.');
    }

    const existingUser = await userRepo.getUserByEmail(email);

    //check if existing user
    if(existingUser) {
        throw new Error('An account with this email already exists.')
    }

    const existingDriver = await driverRepo.getDriverByLicence(licenceNumber);

    //check if existing driver 
    if(existingDriver) {
        throw new Error('A driver with this licence already exists.')
    }

    //hash password for storage in database
    const hashedPassword = await bcrypt.hash(password, 10);

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();
        //register new user into the user table
        const [userResult] = await connection.execute(
            `INSERT INTO User
            (firstName, lastName, email, userPassword, phoneNumber)
            VALUES (?, ?, ?, ?, ?)`,
            [firstName, lastName, email, hashedPassword, phoneNumber]
        );

        const userId = userResult.insertId;

        //after successfully inserting in user table, register a new driver
        await driverRepo.registerDriver(connection, userId, licenceNumber, licenceType, licenceExpiry);

        await connection.commit();

        return userId;
    }
    catch (error) {
        await connection.rollback();
        throw error;
    }
    finally {
        connection.release();
    }
}

async function getAllDrivers() {
    return await driverRepo.getAllDrivers();
}

async function getDriverById(userId) {
    const driver = await driverRepo.getDriverById(userId);

    if(!driver) {
        throw new Error('Driver does not exist.')
    }

    return driver;
}

async function updateDriver(userId, driverData) {
    const existingDriver = await driverRepo.getDriverById(userId);

    if(!existingDriver) {
        throw new Error('Driver does not exist.')
    }

    const {firstName, lastName, email, phoneNumber, licenceNumber, licenceType, licenceExpiry} = driverData;

    if(!firstName || !lastName || !email || !licenceNumber || licenceType || licenceExpiry) {
        throw new Error('All required fields need to be filled in.')
    }

    const existingUser = await userRepo.getUserByEmail(email);

    if(existingUser && existingUser.userId !== Number(userId)) {
        throw new Error('An account with this email already exists');
    }

    const existingLicence = await driverRepo.getDriverByLicence(licenceNumber);

    if(existingLicence && existingLicence.userId !== Number(userId)) {
        throw new Error('A driver with this licence already exists');
    }

    await driverRepo.updateDriver(userId, firstName, lastName, email, phoneNumber, licenceNumber, licenceType, licenceExpiry);
}

async function deleteDriver(userId) {
    const existingDriver = await driverRepo.getDriverById(userId);

    if(!existingDriver) {
        throw new Error('Driver does not exist.')
    }

    await driverRepo.deleteDriver(userId);
}

module.exports = {registerDriver, getAllDrivers, getDriverById, updateDriver, deleteDriver};