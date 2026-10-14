const vehicleRepo = require('../repositories/vehicleRepository');

//valid availability statuses for each vehicle
const STATUSES = ['Available', 'Allocated', 'Maintenance', 'Inactive'];

async function registerVehicle(vehicleData) {
    //assigns values to each attribute using parameter data
    const {registrationNumber, make, model, modelYear, availabilityStatus} = vehicleData;

    if(!registrationNumber || !make || !model || !modelYear) {
        throw new Error('The vehicle registration, make, model, and year of manufacture are required.')
    }

    //Set the availability status, using "Available" as the default if no value was provided
    const vehicleAvailabilityStatus = availabilityStatus || 'Available';

    if(!STATUSES.includes(vehicleAvailabilityStatus)) {
        throw new Error('The provided vehicle availability status is invalid.');
    }

    //check if vehicle exists
    const existingVehicle = await vehicleRepo.getVehicleByRegNum(registrationNumber);

    if(existingVehicle) {
        throw new Error('A vehicle with this registration number already exists.')
    }

    return await vehicleRepo.registerVehicle(registrationNumber, make, model, modelYear, vehicleAvailabilityStatus);
}

async function getAllVehicles() {
    //return all vehicles
    return await vehicleRepo.getAllVehicles();
}

async function getVehicleById(vehicleId) {
    //return specific vehicle if it exists
    const vehicle = await vehicleRepo.getVehicleById(vehicleId);

    if(!vehicle) {
        throw new Error('This vehicle does not exist.')
    }

    return vehicle;
}

async function updateVehicleDetails(vehicleId, vehicleData) {
    //check if vehicle exists
    const existingVehicle = await vehicleRepo.getVehicleById(vehicleId);

    if(!existingVehicle) {
        throw new Error('This vehicle does not exist.')
    }

    //assign values to attributes and check that all required values are present
    const {registrationNumber, make, model, modelYear, availabilityStatus} = vehicleData;

    if(!registrationNumber || !make || !model || !modelYear || !availabilityStatus) {
        throw new Error('Please fill in all the required fields.')
    }

    //check if valid availability status
    if(!STATUSES.includes(availabilityStatus)) {
        throw new Error('The vehicle availability status is invalid.');
    }

    //check if no vehicle already exists that matches the updated registration number
    const vehicleWithReg = await vehicleRepo.getVehicleByRegNum(registrationNumber);

    if(vehicleWithReg && vehicleWithReg.vehicleId !== Number(vehicleId)) {
        throw new Error('A vehicle that uses this registration number already exists.');
    }

    await vehicleRepo.updateVehicleDetails(vehicleId, registrationNumber, make, model, modelYear, availabilityStatus);
}

async function deleteVehicle(vehicleId) {
    //delete a vehicle from the database if it exists
    const existingVehicle = await vehicleRepo.getVehicleById(vehicleId);

    if(!existingVehicle) {
        throw new Error('The speicified vehivle does not exist.')
    }

    await vehicleRepo.deleteVehicle(vehicleId);
}

module.exports = {registerVehicle, getAllVehicles, getVehicleById, updateVehicleDetails, deleteVehicle};