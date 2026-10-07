const allocationService = require('../services/allocationService');

async function createAllocation(req, res) {
    try {
        //create an allocation and return message upon success
        const allocationId = await allocationService.createAllocation(req.body);

        res.status(201).json({
            message: 'Vehicle successfully allocated.',
            allocationId
        });
    }
    catch (error) {
        //error message upon failure
        res.status(400).json({
            message: error.message
        });
    }
}

async function getAllAllocations(req, res) {
    try {
        //get all allocations and return them as json payload
        const allocations = await allocationService.getAllAllocations();

        res.status(200).json(allocations);
    }
    catch (error) {
        //error message upon failure
        res.status(500).json({
            message: error.message
        });
    }
}

async function getAllocationById(req, res) {
    try {
        //get a specific allocation and return as json
        const allocation = await allocationService.getAllocationById(req.params.id);

        res.status(200).json(allocation);
    }
    catch (error) {
        //error message upon failure
        res.status(404).json({
            message: error.message
        });
    }
}

async function updateAllocation(req, res) {
    try {
        //update the details of an allocation and return message upon success
        await allocationService.updateAllocation(req.params.id, req.body);

        res.status(200).json({
            message: 'Vehicle allocation updated successfully.'
        });
    }
    catch (error) {
        //error message if failed to update
        res.status(400).json({
            message: error.message
        });
    }
}

async function deleteAllocation(req, res) {
    try {
        //delete an allocation and return a message on success
        await allocationService.deleteAllocation(req.params.id);

        res.status(200).json({
            message: 'Allocation deleted successfully.'
        });
    }
    catch (error) {
        //error message upon failure
        res.status(404).json({
            messsage: error.message
        });
    }
}

module.exports = {createAllocation, getAllAllocations, getAllocationById, updateAllocation, deleteAllocation};