const vehicleRepo = require('../repositories/vehicleRepository');
const maintenanceRepo = require('../repositories/maintenanceRepository');

//define the maintenance statuses and job types accepted by the service
const MAINTENANCE_STATUSES = ['Scheduled', 'In Progress', 'Completed'];
const MAINTENANCE_TYPES = ['Service', 'Repair', 'Tyre Replacement', 'Brake Service', 'Battery Replacement', 'Other'];

//check the submitted details and vehicle before creating a maintenance record
async function createMaintenanceRecord(maintenanceData) {
    const {vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus} = maintenanceData;

    if(!vehicleId || !maintenanceType || !scheduledDate || odometerReading === undefined || !cost) {
        throw new Error('The vehicle, maintenance type, scheduled date, odometer reading, and cost are required.')
    }

    const status = maintenanceStatus || 'Scheduled';

    if(!MAINTENANCE_STATUSES.includes(status)) {
        throw new Error('The maintenance status is invalid.')
    }

    if(!MAINTENANCE_TYPES.includes(maintenanceType)) {
        throw new Error('The maintenance type is invalid.')
    }

    if(completedDate && completedDate < scheduledDate) {
        throw new Error('The completed date cannot be before the scheduled date');
    }

    if(Number(odometerReading) < 0) {
        throw new Error('The odometer reading cannot be a negative value.');
    }

    const maintenanceCost = Number(cost);

    if(maintenanceCost < 0) {
        throw new Error('The cost cannot be negative.');
    }

    //confirm that the vehicle exists before saving the maintenance record
    const vehicle = await vehicleRepo.getVehicleById(vehicleId);

    if(!vehicle) {
        throw new Error('This vehicle does not exist.');
    }

    return await maintenanceRepo.createMaintenanceRecord(vehicleId, maintenanceType, scheduledDate, 
        completedDate || null, odometerReading, cost, description || null, status);
}

//retrieve all maintenance records through the repository
async function getAllMaintenanceRecords() {
    return await maintenanceRepo.getAllMaintenanceRecords();
}

//retrieve the selected record and reject the request if it does not exist
async function getMaintenanceRecordById(maintenanceId) {
    const maintenance = await maintenanceRepo.getMaintenanceRecordById(maintenanceId);

    if(!maintenance) {
        throw new Error('This maintenance record does not exist.')
    }

    return maintenance;
}

//confirm the record exists and check its replacement details before saving changes
async function updateMaintenanceRecord(maintenanceId, maintenanceData) {
    const existingMaintenance = await maintenanceRepo.getMaintenanceRecordById(maintenanceId);

    if(!existingMaintenance) {
        throw new Error('This maintenance record does not exist.')
    }

    const {vehicleId, maintenanceType, scheduledDate, completedDate, odometerReading, cost, description, maintenanceStatus} = maintenanceData;

    if(!vehicleId || !maintenanceType || !scheduledDate || !odometerReading === undefined || !cost) {
        throw new Error('The vehicle, maintenance type, scheduled date, odometer reading, and cost are required.')
    }

    const status = maintenanceStatus || 'Scheduled';

    if(!MAINTENANCE_STATUSES.includes(status)) {
        throw new Error('The maintenance status is invalid.')
    }

    if(!MAINTENANCE_TYPES.includes(maintenanceType)) {
        throw new Error('The maintenance type is invalid.')
    }

    if(completedDate && completedDate < scheduledDate) {
        throw new Error('The completed date cannot be before the scheduled date');
    }

    if(Number(odometerReading) < 0) {
        throw new Error('The odometer reading cannot be a negative value.');
    }

    const maintenanceCost = Number(cost);

    if(maintenanceCost < 0) {
        throw new Error('The cost cannot be negative.');
    }

    const vehicle = await vehicleRepo.getVehicleById(vehicleId);

    if(!vehicle) {
        throw new Error('This vehicle does not exist.');
    }

    return await maintenanceRepo.updateMaintenanceRecord(maintenanceId, vehicleId, maintenanceType, scheduledDate, 
        completedDate || null, odometerReading, cost, description || null, status);
}

//confirm that the maintenance record exists before requesting deletion
async function deleteMaintenanceRecord(maintenanceId) {
    const existingMaintenance = await maintenanceRepo.getMaintenanceRecordById(maintenanceId);

    if(!existingMaintenance) {
        throw new Error('This maintenance record does not exist.')
    }

    return await maintenanceRepo.deleteMaintenanceRecord(maintenanceId);
}

module.exports = {createMaintenanceRecord, getAllMaintenanceRecords, getMaintenanceRecordById, updateMaintenanceRecord, deleteMaintenanceRecord};