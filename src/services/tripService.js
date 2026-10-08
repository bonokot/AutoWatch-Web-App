const vehicleRepo = require('../repositories/vehicleRepository');
const driverRepo = require('../repositories/driverRepository');
const tripRepo = require('../repositories/tripRepository');

async function createTrip(tripData) {
    const {vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, 
        endOdometerReading, tripPurpose} = tripData;

    if (!vehicleId || !driverId || !startDateTime || !endDateTime || 
        startOdometerReading === undefined || endOdometerReading === undefined || !tripPurpose) 
        {
            throw new Error(
                'The vehicle, driver, start and end datetime, odometer readings, and trip purpose are required.');
        }
    
    if (new Date(startDateTime) > new Date(endDateTime)) {
        throw new Error('The start time cannot be after the end time.');
    }

    if (Number(startOdometerReading) > Number(endOdometerReading))
    {
        throw new Error('The start odometer reading cannot be greater than the end odometer reading.')
    }

    const vehicle = await vehicleRepo.getVehicleById(vehicleId);
    const driver = await driverRepo.getDriverById(driverId);

    if (!vehicle) {
        throw new Error('This vehicle does not exist.');
    }

    if (!driver) {
        throw new Error('This driver does not exist.');
    }

    if(vehicle.availabilityStatus === 'Maintenance') {
        throw new Error('A vehicle cannot be used for a trip while it is under maintenance.');
    }

    if(vehicle.availabilityStatus === 'Inactive') {
        throw new Error('A vehicle cannot be used for a trip while it is inactive.');
    }

    return await tripRepo.createTrip(vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, 
        endOdometerReading, tripPurpose);
}

async function getAllTrips() {
    return await tripRepo.getAllTrips();
}

async function getTripById(tripId) {
    const trip = await tripRepo.getTripById(tripId);

    if(!trip) {
        throw new Error('This trip does not exist.');
    }

    return trip;
}

async function updateTrip(tripId, tripData) {
    const existingTrip = await tripRepo.getTripById(tripId);

    if(!existingTrip) {
        throw new Error('This trip does not exist.');
    }

    const {vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, 
        endOdometerReading, tripPurpose} = tripData;

    if (!vehicleId || !driverId || !startDateTime || !endDateTime || 
        startOdometerReading === undefined || endOdometerReading === undefined || !tripPurpose) 
        {
            throw new Error(
                'The vehicle, driver, start and end datetime, odometer readings, and trip purpose are required.');
        }

    if (new Date(startDateTime) > new Date(endDateTime)) {
        throw new Error('The start time cannot be after the end time.');
    }

    if (Number(startOdometerReading) > Number(endOdometerReading))
    {
        throw new Error('The start odometer reading cannot be greater than the end odometer reading.')
    }

    const vehicle = await vehicleRepo.getVehicleById(vehicleId);
    const driver = await driverRepo.getDriverById(driverId);

    if (!vehicle) {
        throw new Error('This vehicle does not exist.');
    }

    if (!driver) {
        throw new Error('This driver does not exist.');
    }

    if(vehicle.availabilityStatus === 'Maintenance') {
        throw new Error('A vehicle cannot be used for a trip while it is under maintenance.');
    }

    if(vehicle.availabilityStatus === 'Inactive') {
        throw new Error('A vehicle cannot be used for a trip while it is inactive.');
    }

    return await tripRepo.updateTrip(tripId, vehicleId, driverId, startDateTime, endDateTime, startOdometerReading, 
        endOdometerReading, tripPurpose);
}

async function deleteTrip(tripId) {
    const existingTrip = await tripRepo.getTripById(tripId);

    if(!existingTrip) {
        throw new Error('This trip does not exist.');
    }

    return await tripRepo.deleteTrip(tripId);
}

module.exports = {createTrip, getAllTrips, getTripById, updateTrip, deleteTrip};