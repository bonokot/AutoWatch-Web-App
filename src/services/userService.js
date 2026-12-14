const bcrypt = require('bcrypt');
const userRepo = require('../repositories/userRepository');
const e = require('express');

//validate registration details and create a user with a hashed password
async function registerUser(userData) {
    const{firstName, lastName, email, password, phoneNumber} = userData;

    //reject registrations that don't have all required field filled in
    if (!firstName || !lastName || !email || !password) {
        throw new Error('First name, last name, email, and password are required fields.')
    }

    //prevent registration with an email address that is already linked to an account
    const existingUser = await userRepo.getUserByEmail(email);

    if (existingUser) {
        throw new Error('A user with this email address already exists.')
    }

    //apply hashing algorithm to the password using a cost factor of 10
    const hashedPassword = await bcrypt.hash(password, 10);

    return await userRepo.registerUser(firstName, lastName, email, hashedPassword, phoneNumber);
}

//retrieve all user profiles via the repository
async function getAllUsers() {
    return await userRepo.getAllUsers();
}

//Retrieve a user that matches the ID
async function getUserById(userId) {
    const user = await userRepo.getUserById(userId);
    if(!user) {
        //reject the request if the user cannot be found
        throw new Error("The user could not be found.")
    }

    return user;
}

//update the details of the user with the given ID
async function updateUser(userId, userData) {
    const existingUser = await userRepo.getUserById(userId);

    //verify the user
    if(!existingUser) {
        throw new Error("The user could not be found.")
    }

    const {firstName, lastName, email, phoneNumber} = userData;

    if(!firstName || !lastName || !email) {
        throw new Error('Your first name, last name, and email are required.')
    }

    //check if there is an account with the same email as the updated one
    const userWithEmail = await userRepo.getUserByEmail(email);

    if(userWithEmail && userWithEmail.userId !== Number(userId)) {
        throw new Error('A user with this email already exists');
    }

    return await userRepo.updateUser(userId, firstName, lastName, email, phoneNumber);
}

//deletes the user with the given ID from the system
async function deleteUser(userId) {
    //check for user validity then confirm deletion
    const existingUser = await userRepo.getUserById(userId);

    if(!existingUser) {
        throw new Error('The user could not be found.')
    }

    return await userRepo.deleteUser(userId);
}

module.exports = {registerUser, getAllUsers, getUserById, updateUser, deleteUser};