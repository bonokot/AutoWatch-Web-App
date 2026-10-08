const maintenanceService = require('../services/maintenanceService');

async function createMaintenanceRecord(req, res) {
    try{
        const maintenanceId = await maintenanceService.createMaintenanceRecord(req.body);

        res.status(201).json({
            message: 'Maintenance record successfully created.',
            maintenanceId
        });
    }
    catch(error) {
        res.status(400).json({
            message: error.message
        })
    }
}

async function getAllMaintenanceRecords(req, res) {
    try{
        const maintenanceRecords = await maintenanceService.getAllMaintenanceRecords();

        res.status(200).json(maintenanceRecords);
    }
    catch(error) {
        res.status(500).json({
            message: error.message
        });
    }
}

async function getMaintenanceRecordById(req, res) {
    try {
        const maintenanceRecord = await maintenanceService.getMaintenanceRecordById(req.params.id);

        res.status(200).json(maintenanceRecord);
    }
    catch(error) {
        res.status(404).json({
            message: error.message
        });
    }
}

async function updateMaintenanceRecord(req, res) {
    try {
        await maintenanceService.updateMaintenanceRecord(req.params.id, req.body);

        res.status(200).json({
            message: 'Maintenance record successfully update.'
        });
    }
    catch(error) {
        res.status(400).json({
            message: error.message
        });
    }
}

async function deleteMaintenanceRecord(req, res) {
    try {
        await maintenanceService.deleteMaintenanceRecord(req.params.id);

        res.status(200).json({
            message: 'Maintenance record successfully deleted.'
        });
    }
    catch(error) {
        res.status(404).json({
            message: error.message
        });
    }
}

module.exports = {createMaintenanceRecord, getAllMaintenanceRecords, getMaintenanceRecordById, updateMaintenanceRecord, deleteMaintenanceRecord};