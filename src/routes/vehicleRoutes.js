const vehicleController = require('../controllers/vehicleController');
const express = require('express');
const router = express.Router();

router.post('/', vehicleController.registerVehicle);
router.get('/', vehicleController.getAllVehicles);
router.get('/:id', vehicleController.getVehicleById);
router.put('/:id', vehicleController.updateVehicleDetails);
router.delete('/:id', vehicleController.deleteVehicle);

module.exports = router;