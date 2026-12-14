const maintenanceService = require('../services/maintenanceService');

//create a maintenance record from the submitted details and return its ID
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

//return all maintenance records as a JSON response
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

//return the maintenance record matching the ID supplied in the URL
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

//update the selected maintenance record using the request body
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

//delete the selected maintenance record and return confirmation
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