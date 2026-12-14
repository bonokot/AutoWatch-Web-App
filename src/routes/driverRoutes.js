const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const {authenticateToken, authoriseRoles} = require('../middleware/authenticationMiddleware');

//restrict driver management functionality to the fleet manager
router.post('/', authenticateToken, authoriseRoles('Manager'), driverController.registerDriver);
router.get('/', authenticateToken, authoriseRoles('Manager'), driverController.getAllDrivers);
router.get('/:id', authenticateToken, authoriseRoles('Manager'), driverController.getDriverById);
router.put('/:id', authenticateToken, authoriseRoles('Manager'), driverController.updateDriver);
router.delete('/:id', authenticateToken, authoriseRoles('Manager'), driverController.deleteDriver);

module.exports = router;