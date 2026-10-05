const managerService = require('../services/managerService');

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