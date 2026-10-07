const allocationRepo = require('../repositories/allocationRepository');
const vehicleRepo = require('../repositories/vehicleRepository');
const driverRepo = require('../repositories/driverRepository');
const { all } = require('../app');

async function createAllocation(allocationData) {
    const {vehicleId, driverId, startDate, endDate} = allocationData;

    //check that all required fields are completed
    if(!vehicleId || !driverId || !startDate || !endDate) {
        throw new Error('The vehicle, driver, start date, and end date are all required.');
    }

    //make sure the end date is not before the start date
    if(endDate < startDate) {
        throw new Error('End date cannot be before the start date.');
    }

    //check if the vehicle and driver exist
    const vehicle = await vehicleRepo.getVehicleById(vehicleId);
    const driver = await driverRepo.getDriverById(driverId);

    if(!vehicle) {
        throw new Error('Vehicle does not exist.')
    }

    if(!driver) {
        throw new Error('Driver does not exist.')
    }

    //check that the vehicle is available for allocation
    if(vehicle.availabilityStatus === 'Maintenance') {
        throw new Error('This vehicle is undergoing maintenance and therefore cannot be allocated.')
    }

    if(vehicle.availabilityStatus === 'Inactive') {
        throw new Error('This vehicle is inactive and therefore cannot be allocated.')
    }

    const allocationId = await allocationRepo.createAllocation(vehicleId, driverId, startDate, endDate);

    return allocationId;
}

async function getAllAllocations() {
    //get all vehicle allocations
    return await allocationRepo.getAllAllocations();
}

async function getAllocationById(allocationId) {
    //get an allocation and return it if the ID is valid
    const allocation = await allocationRepo.getAllocationById(allocationId);

    if(!allocation) {
        throw new Error('This vehicle allocation does not exist.')
    }

    return allocation;
}

async function updateAllocation(allocationId, allocationData) {
    //check if vehicle allocation exists
    const existingAllocation = await allocationRepo.getAllocationById(allocationId);

    if(!existingAllocation) {
        throw new Error('This vehicle allocation does not exist');
    }

    const {vehicleId, driverId, startDate, endDate} = allocationData;

    //make sure all required fields are completed
    if(!vehicleId || !driverId || !startDate || !endDate) {
        throw new Error('The vehicle, driver, start date, and end date are all required.');
    }

    //check for end date validity
    if(endDate < startDate) {
        throw new Error('End date cannot be before the start date.');
    }

    //check for existence of the updated driver and vehicle
    const vehicle = await vehicleRepo.getVehicleById(vehicleId);
    const driver = await driverRepo.getDriverById(driverId);

    if(!vehicle) {
        throw new Error('This vehicle does not exist.');
    }

    if(!driver) {
        throw new Error('This driver does not exist.')
    }

    //check for availability of updated vehicle
    if(vehicle.availabilityStatus === 'Maintenance') {
        throw new Error('This vehicle is undergoing maintenance and therefore cannot be allocated.')
    }

    if(vehicle.availabilityStatus === 'Inactive') {
        throw new Error('This vehicle is inactive and therefore cannot be allocated.')
    }

    await allocationRepo.updateAllocation(allocationId, vehicleId, driverId, startDate, endDate);
}

async function deleteAllocation(allocationId) {
    //delete an allocation if it exists
    const allocation = await allocationRepo.getAllocationById(allocationId);

    if(!allocation) {
        throw new Error('This allocation does not exist.')
    }

    await allocationRepo.deleteAllocation(allocationId);
}

module.exports = {createAllocation, getAllAllocations, getAllocationById, updateAllocation, deleteAllocation};