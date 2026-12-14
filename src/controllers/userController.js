const userService = require('../services/userService');

//create a user from the info suppplied in the request body and return the user ID
async function registerUser(req, res) {
    try {
        const userId = await userService.registerUser(req.body);

        res.status(201).json({
            message: 'User successfully registered.',
            userId
        });
    }
    catch(error) {
        res.status(400).json({
            message: error.message
        });
    }
}

//return all users in the database as a JSON response
async function getAllUsers(req, res) {
    try {
        const users = await userService.getAllUsers();

        res.status(200).json(users);
    }
    catch(error) {
        res.status(500).json({
            message: error.message
        });
    }
}

//return the user mathcing the URL ID
async function getUserById(req, res) {
    try {
        const user = await userService.getUserById(req.params.id);

        res.status(200).json(user);
    }
    catch(error) {
        res.status(500).json({
            message: error.message
        });
    }
}

//update the selected user's profile
async function updateUser(req, res) {
    try {
        await userService.updateUser(req.params.id, req.body);

        res.status(200).json({
            message: 'User information successfully updated.'
        });
    }
    catch(error) {
        res.status(400).json({
            message: error.message
        });
    }
}

//delete the selected user and return a confirmation message
async function deleteUser(req, res) {
    try {
        await userService.deleteUser(req.params.id);

        res.status(200).json({
            message: 'User successfully deleted.'
        });
    }
    catch(error) {
        res.status(404).json({
            message: error.message
        });
    }
}

module.exports = {registerUser, getAllUsers, getUserById, updateUser, deleteUser};