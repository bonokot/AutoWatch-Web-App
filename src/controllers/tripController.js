const tripService = require('../services/tripService');

//create a manual trip from the request body and return its generated ID
async function createTrip(req, res) {
    try {
        const tripId = await tripService.createTrip(req.body);

        res.status(201).json({
            message: 'Trip successfully created.',
            tripId
        });
    }
    catch(error) {
        res.status(400).json({
            message: error.message
        });
    }
}

//return all recorded trips as a JSON response
async function getAllTrips(req, res) {
    try {
        const trips = await tripService.getAllTrips();

        res.status(200).json(trips);
    }
    catch(error) {
        res.status(400).json({
            message: error.message
        });
    }
}

//retrieve the trip matching the ID supplied in the URL
async function getTripById(req, res) {
    try {
        const trip = await tripService.getTripById(req.params.id);

        res.status(200).json(trip);
    }
    catch (error) {
        const statusCode = error.message === 'Trip could not be found' ? 400 : 500;
        res.status(statusCode).json({
            message: error.message
        });
    }
}

//update the selected trip using the submitted details
async function updateTrip(req, res) {
    try {
        await tripService.updateTrip(req.params.id, req.body);

        res.status(200).json({
            message: 'Trip details updated successfully.'
        });
    }
    catch (error) {
        const statusCode = error.message === 'Trip could not be found' ? 400 : 500;
        res.status(statusCode).json({
            message: error.message
        });
    }
}

//delete the selected trip and return a confirmation message
async function deleteTrip(req, res) {
    try {
        await tripService.deleteTrip(req.params.id);

        res.status(200).json({
            message: 'Trip successfully deleted.'
        });
    }
    catch (error) {
        const statusCode = error.message === 'Trip could not be found' ? 400 : 500;
        res.status(statusCode).json({
            message: error.message
        });
    }
}

module.exports = {createTrip, getAllTrips, getTripById, updateTrip, deleteTrip};