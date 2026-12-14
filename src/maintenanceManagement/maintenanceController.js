const maintenanceService = require('./maintenanceService');

//return known errors
function sendError(res, error) {
    if (!error.statusCode) {
        console.error('Maintenance request failed:', error);
    }

    const retryable = ['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(error.code);

    res.status(error.statusCode || (retryable ? 409 : 500)).json({
        message: error.statusCode ? error.message : retryable
            ? 'The record is being updated. Refresh and try again.'
            : 'Unable to process the maintenance request.',
    });
}

//return all maintenance records as JSON
async function getAllRecords (req, res) {
    try { 
        res.json(await maintenanceService.getAllRecords()); 
    }
    catch (error) { 
        sendError(res, error); 
    }
}

//return the maintenance record identified by the URL parameter
async function getRecordById (req, res) {
    try { 
        res.json(await maintenanceService.getRecordById(req.params.maintenanceId)); 
    }
    catch (error) { 
        sendError(res, error); 
    }
}

//create a maintenance record and return its ID and saved details
async function createRecord (req, res) {
    try {
        const record = await maintenanceService.createRecord(req.body);
        res.status(201).json({ 
            message: 'Maintenance record created.', 
            maintenanceId: record.maintenanceId, 
            data: record 
        });
    } catch (error) { 
        sendError(res, error); 
    }
}

//update the selected maintenance record and return its saved details
async function updateRecord (req, res) {
    try {
        const record = await maintenanceService.updateRecord(req.params.maintenanceId, req.body);
        res.json({ 
            message: 'Maintenance record updated.', 
            data: record 
        });
    } catch (error) { 
        sendError(res, error); 
    }
}

//request deletion of scheduled maintenance and return confirmation
async function deleteRecord (req, res) {
    try {
        await maintenanceService.deleteRecord(req.params.maintenanceId);
        res.json({ 
            message: 'Scheduled maintenance deleted.' 
        });
    } catch (error) { 
        sendError(res, error); 
    }
}

module.exports = {getAllRecords, getRecordById, createRecord, updateRecord, deleteRecord};