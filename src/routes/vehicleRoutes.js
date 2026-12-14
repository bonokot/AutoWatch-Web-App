const express = require('express');
const vehicleController = require('../controllers/vehicleController.js');
const authenticationMiddleware = require('../middleware/authenticationMiddleware.js');

const { authenticateToken, authoriseRoles} = authenticationMiddleware;
const router = express.Router();

//mount the vehicle image routes under the selected vehicle's ID
router.use('/:id/image', require('./vehicleImageRoutes'));

//require an authentication token for all vehicle routes
router.use(authenticateToken);
router.post('/', authoriseRoles('Manager'), vehicleController.registerVehicle);
router.get('/', authoriseRoles('Manager', 'Driver'), vehicleController.getAllVehicles);
router.get('/:id', authoriseRoles('Manager', 'Driver'), vehicleController.getVehicleById);
router.put('/:id', authoriseRoles('Manager'), vehicleController.updateVehicleDetails);
router.delete('/:id', authoriseRoles('Manager'), vehicleController.deleteVehicle);

module.exports = router;