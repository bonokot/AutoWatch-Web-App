driverService = require('../services/driverService');

//register a new driver and return the shared user ID as the driver ID
async function registerDriver(req, res) {
    try {
        const userId = await driverService.registerDriver(req.body);

        res.status(201).json({
            message: "Driver successfully registered.",
            driverId: userId
        });
    }
    catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}


//return all drivers with their account details
async function getAllDrivers(req, res) {
    try {
        const drivers = await driverService.getAllDrivers();

        res.status(200).json(drivers);
    }
    catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}

//return a specific driver's account info using the supplied ID
async function getDriverById(req, res) {
    try {
        const driver = await driverService.getDriverById(req.params.id);

        res.status(200).json(driver);
    }
    catch (error) {
        res.status(404).json({
            message: error.message
        });
    }
}

//submit the selected driver's account info changes to the service
async function updateDriver(req, res) {
    try {
        await driverService.updateDriver(req.params.id, req.body);

        res.status(200).json({
            message: "Driver information successfully updated."
        });
    }
    catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

//delete the driver matching the supplied ID and return a confirmation message
async function deleteDriver(req, res) {
    try {
        await driverService.deleteDriver(req.params.id);

        res.status(200).json({
            message: "Driver successfully deleted."
        });
    }
    catch (error) {
        res.status(404).json({
            message: error.message
        });
    }
}

module.exports = {registerDriver, getAllDrivers, getDriverById, updateDriver, deleteDriver};