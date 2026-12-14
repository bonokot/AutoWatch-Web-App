const vehicleRepo = require('../repositories/vehicleRepository');

//acceptable availability statuses for each vehicle
const STATUSES = ['Available', 'Allocated', 'Maintenance', 'Inactive'];

async function registerVehicle(vehicleData) {
    const {registrationNumber, make, model, modelYear, availabilityStatus} = vehicleData;

    //check that all required fields are completed
    if(!registrationNumber || !make || !model || !modelYear) {
        throw new Error('The vehicle registration, make, model, and year of manufacture are required.')
    }

    //set the availability status, using "Available" as the default if no value was provided
    const vehicleAvailabilityStatus = availabilityStatus || 'Available';

    if(!STATUSES.includes(vehicleAvailabilityStatus)) {
        throw new Error('The provided vehicle availability status is invalid.');
    }

    //reject a vehicle if its regitration plate matches that of an existing vehicle
    const existingVehicle = await vehicleRepo.getVehicleByRegNum(registrationNumber);

    if(existingVehicle) {
        throw new Error('A vehicle with this registration number already exists.')
    }

    return await vehicleRepo.registerVehicle(registrationNumber, make, model, modelYear, vehicleAvailabilityStatus);
}

//retrieve all vehicles through the repository
async function getAllVehicles() {
    return await vehicleRepo.getAllVehicles();
}

//retrive the vehicle matching the supplied vehicle ID
async function getVehicleById(vehicleId) {
    const vehicle = await vehicleRepo.getVehicleById(vehicleId);

    //reject the request if the vehicle does not exist
    if(!vehicle) {
        throw new Error('This vehicle does not exist.')
    }

    return vehicle;
}

//update the selected vehicle's details
async function updateVehicleDetails(vehicleId, vehicleData) {
    const existingVehicle = await vehicleRepo.getVehicleById(vehicleId);

    //reject request if vehicle doesn't exist
    if(!existingVehicle) {
        throw new Error('This vehicle does not exist.')
    }

    const {registrationNumber, make, model, modelYear, availabilityStatus} = vehicleData;

    //ensure presence of all required fields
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

//delete the selected vehicle from the database if it exists
async function deleteVehicle(vehicleId) {
    const existingVehicle = await vehicleRepo.getVehicleById(vehicleId);

    if(!existingVehicle) {
        throw new Error('The speicified vehivle does not exist.')
    }

    await vehicleRepo.deleteVehicle(vehicleId);
}

module.exports = {registerVehicle, getAllVehicles, getVehicleById, updateVehicleDetails, deleteVehicle};