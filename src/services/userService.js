const bcrypt = require('bcrypt');
const userRepo = require('../repositories/userRepository');
const e = require('express');

async function registerUser(userData) {
    const{firstName, lastName, email, password, phoneNumber} = userData;

    //check that all required fields have been filled in
    if (!firstName || !lastName || !email || !password) {
        throw new Error('First name, last name, email, and password are required fields.')
    }

    //check if a user with the same email exists
    const existingUser = await userRepo.getUserByEmail(email);

    if (existingUser) {
        throw new Error('A user with this email address already exists.')
    }

    //apply hashing algorithm to the password
    const hashedPassword = await bcrypt.hash(password, 10);

    return await userRepo.registerUser(firstName, lastName, email, hashedPassword, phoneNumber);
}

async function getAllUsers() {
    return await userRepo.getAllUsers();
}

async function getUserById(userId) {
    const user = await userRepo.getUserById(userId);
    if(!user) {
        throw new Error("The user could not be found.")
    }

    return user;
}

async function updateUser(userId, userData) {
    const existingUser = await userRepo.getUserById(userId);
    if(!user) {
        throw new Error("The user could not be found.")
    }

    const {firstName, lastName, email, phoneNumber} = userData;

    if(!firstName || !lastName || !email) {
        throw new Error('Your first name, last name, and email are required.')
    }

    //check if a user exists that has a different ID, but the same email as the updated one
    const userWithEmail = await userRepo.getUserByEmail(email);

    if(userWithEmail && userWithEmail.userId !== Number(userId)) {
        throw new Error('A user with this email already exists');
    }

    return await userRepo.updateUser(firstName, lastName, email, phoneNumber);
}

async function deleteUser(userId) {
    const existingUser = await userRepo.getUserById(userId);

    if(!existingUser) {
        throw new Error('The user could not be found.')
    }

    return await userRepo.deleteUser(userId);
}

module.exports = {registerUser, getAllUsers, getUserById, updateUser, deleteUser};