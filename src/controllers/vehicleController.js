const vehicleService = require('../services/vehicleService');

async function registerVehicle(req, res) {
    try {
        //attempt to register a new vehicle
        const vehicleId = await vehicleService.registerVehicle(req.body);

        res.status(201).json({
            message: 'Vehicle registered successfully.',
            vehicleId
        });
    }
    catch (error) {
        //display error message on failure
        res.status(400).json({
            message: error.message
        });
    }
}

async function getAllVehicles(req, res) {
    try {
        //return all vehicles
        const vehicles = await vehicleService.getAllVehicles();

        res.status(200).json(vehicles);
    }
    catch (error) {
        //error message upon failure
        res.status(500).json({
            message: error.message
        });
    }
}

async function getVehicleById(req, res) {
    try {
        //get a vehicle using its ID
        const vehicle = await vehicleService.getVehicleById(req.params.id);

        res.status(200).json(vehicle);
    }
    catch(error) {
        //error message upon failure
        res.status(404).json({
            message: error.message
        });
    }
}

async function updateVehicleDetails(req, res) {
    try {
        //update vehicle info
        await vehicleService.updateVehicleDetails(req.params.id, req.body);

        res.status(200).json({
            message: 'Vehicle information updated successfully.'
        });
    }
    catch (error) {
        //error message upon failure
        res.status(400).json({
            message: error.message
        });
    }
}

async function deleteVehicle(req, res) {
    try {
        //delete a vehicle
        await vehicleService.deleteVehicle(req.params.id);

        res.status(200).json({
            message: 'Vehicle deleted successfully.'
        });
    }
    catch(error) {
        //error messag eupon failure
        res.status(404).json({
            message: error.message
        });
    }
}

module.exports = {registerVehicle, getAllVehicles, getVehicleById, updateVehicleDetails, deleteVehicle};