const managerService = require('../services/managerService');

//register a manager and return the shared user ID as the manager ID
async function registerManager(req,res) {
    try {
        const userId = await managerService.registerManager(req.body);

        res.status(201).json({
            message: 'Manager successfully registered.',
            managerId: userId
        });
    }
    catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

//Return all manager accounts in the form of a JSON response
async function getAllManagers(req, res) {
    try {
        const managers = await managerService.getAllManagers();

        res.status(200).json(managers)
    }
    catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}

//return the manager matching the supplied ID in the URL
async function getManagerById(req, res) {
    try {
        const manager = await managerService.getManagerById(req.params.id);

        res.status(200).json(manager);
    }
    catch (error) {
        res.status(404).json({
            message: error.message
        });
    }
}

//delete the manager matching the supplied ID and return a success message
async function deleteManager(req, res) {
    try {
        await managerService.deleteManager(req.params.id);

        res.status(200).json({
            message: 'Manager was successfully deleted.'
        });
    }
    catch (error) {
        res.status(404).json({
            message: error.message
        });
    }
}

module.exports = {registerManager, getAllManagers, getManagerById, deleteManager};