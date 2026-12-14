const vehicleService = require('../services/vehicleService');

//register the vehicle using the supplied detailsl in the request body
async function registerVehicle(req, res) {
    try {
        const vehicleId = await vehicleService.registerVehicle(req.body);

        res.status(201).json({
            message: 'Vehicle registered successfully.',
            vehicleId
        });
    }
    catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

//retrieve all vehicles for the JSON response
async function getAllVehicles(req, res) {
    try {
        const vehicles = await vehicleService.getAllVehicles();

        res.status(200).json(vehicles);
    }
    catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}

//get the vehicle matching the ID supplied in the URL
async function getVehicleById(req, res) {
    try {
        const vehicle = await vehicleService.getVehicleById(req.params.id);

        res.status(200).json(vehicle);
    }
    catch(error) {
        res.status(404).json({
            message: error.message
        });
    }
}

//update the selected vehicle using the details submitted in the JSON bodyy
async function updateVehicleDetails(req, res) {
    try {
        await vehicleService.updateVehicleDetails(req.params.id, req.body);

        res.status(200).json({
            message: 'Vehicle information updated successfully.'
        });
    }
    catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

//delete the vehicle matching the ID in the URL
async function deleteVehicle(req, res) {
    try {
        await vehicleService.deleteVehicle(req.params.id);

        res.status(200).json({
            message: 'Vehicle deleted successfully.'
        });
    }
    catch(error) {
        res.status(404).json({
            message: error.message
        });
    }
}

module.exports = {registerVehicle, getAllVehicles, getVehicleById, updateVehicleDetails, deleteVehicle};