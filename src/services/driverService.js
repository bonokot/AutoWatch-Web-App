const db = require('../config/database');
const userRepo = require('../repositories/userRepository');
const driverRepo = require('../repositories/driverRepository');
const bcrypt = require('bcrypt');

//validate registration details and create linked user and driver records
async function registerDriver(driverData) {
    const {firstName, lastName, email, password, phoneNumber, licenceNumber, licenceType, licenceExpiry} = driverData;

    //validate that all required fields are filled in
    if(!firstName || !lastName || !email || !password || !licenceNumber || !licenceType || !licenceExpiry) {
        throw new Error('All the required fields must be filled in.');
    }

    const existingUser = await userRepo.getUserByEmail(email);

    //reject an email address that already belongs to a registered account
    if(existingUser) {
        throw new Error('An account with this email already exists.')
    }

    const existingDriver = await driverRepo.getDriverByLicence(licenceNumber);

    //reject a licence number that belongs to another ddriver
    if(existingDriver) {
        throw new Error('A driver with this licence already exists.')
    }

    //hash password for storage in database
    const hashedPassword = await bcrypt.hash(password, 10);

    const connection = await db.getConnection();

    try {
        //create both the user and driver record in a single transaction so they succeeed or fail together
        await connection.beginTransaction();
        //register new user into the user table
        const [userResult] = await connection.execute(
            `INSERT INTO User
            (firstName, lastName, email, userPassword, phoneNumber)
            VALUES (?, ?, ?, ?, ?)`,
            [firstName, lastName, email, hashedPassword, phoneNumber]
        );

        //insert the shared account details into the user table
        const userId = userResult.insertId;

        //link the licence details to the newly created user
        await driverRepo.registerDriver(connection, userId, licenceNumber, licenceType, licenceExpiry);

        await connection.commit();

        return userId;
    }
    catch (error) {
        //undo changes if either transaction fails
        await connection.rollback();
        throw error;
    }
    finally {
        //return the database connection to the pool
        connection.release();
    }
}

//retrieve all drivers through the repository
async function getAllDrivers() {
    return await driverRepo.getAllDrivers();
}

//retrieve a driver via their user ID
async function getDriverById(userId) {
    const driver = await driverRepo.getDriverById(userId);

    //reject the request if the driver doesn't exist
    if(!driver) {
        throw new Error('Driver does not exist.')
    }

    return driver;
}

//update a driver's account using the supplied ID and request body data
async function updateDriver(userId, driverData) {
    const existingDriver = await driverRepo.getDriverById(userId);

    if(!existingDriver) {
        throw new Error('Driver does not exist.')
    }

    //validate the profile and licence info
    const {firstName, lastName, email, phoneNumber, licenceNumber, licenceType, licenceExpiry} = driverData;

    if(!firstName || !lastName || !email || !licenceNumber || !licenceType || !licenceExpiry) {
        throw new Error('All required fields need to be filled in.')
    }

    //check that the updated email doesn't belong to another user
    const existingUser = await userRepo.getUserByEmail(email);

    if(existingUser && existingUser.userId !== Number(userId)) {
        throw new Error('An account with this email already exists');
    }

    //check that the updated licence number isn't associated with another user
    const existingLicence = await driverRepo.getDriverByLicence(licenceNumber);

    if(existingLicence && existingLicence.userId !== Number(userId)) {
        throw new Error('A driver with this licence already exists');
    }

    await driverRepo.updateDriver(userId, firstName, lastName, email, phoneNumber, licenceNumber, licenceType, licenceExpiry);
}

//delete the driver matching the supplied user ID
async function deleteDriver(userId) {
    const existingDriver = await driverRepo.getDriverById(userId);

    //check that the driver exists, then delete them
    if(!existingDriver) {
        throw new Error('Driver does not exist.')
    }

    await driverRepo.deleteDriver(userId);
}

module.exports = {registerDriver, getAllDrivers, getDriverById, updateDriver, deleteDriver};