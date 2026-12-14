const express = require('express');
const authenticationMiddleware = require('../middleware/authenticationMiddleware.js');
const maintenanceService = require('./maintenanceService.js');
const maintenanceController = require('./maintenanceController.js');
const startReconciler = require('./maintenanceReconciler.js');

const { authenticateToken, authoriseRoles } = authenticationMiddleware;
const router = express.Router();
//start background synchronisation of vehicle availability with maintenance records
startReconciler(maintenanceService);

//restrict every maintenance management endpoint to authenticated managers
router.use(authenticateToken, authoriseRoles('Manager'));
router.get('/', maintenanceController.getAllRecords);
router.get('/:maintenanceId', maintenanceController.getRecordById);
router.post('/', maintenanceController.createRecord);
router.put('/:maintenanceId', maintenanceController.updateRecord);
router.delete('/:maintenanceId', maintenanceController.deleteRecord);

module.exports = router;