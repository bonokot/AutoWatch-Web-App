const maintenanceController = require('../controllers/maintenanceController');
const express = require('express');
const router = express.Router();
const {authenticateToken, authoriseRoles} = require('../middleware/authenticationMiddleware');

//load the maintenance management router and log any import failure
const maintenanceRoutePromise = import('../maintenanceManagement/maintenanceRoutes.js');
maintenanceRoutePromise.catch((error) => {
    console.error('Maintenance router failed to load:', error);
});

//pass requests through the maintenance management router before the original handlers
router.use((request, response, next) => {
    maintenanceRoutePromise
        .then(({ default: maintenance_router }) => {
            maintenance_router(request, response, next);
        })
        .catch(next);
});

router.post('/', authenticateToken, authoriseRoles('Manager'), maintenanceController.createMaintenanceRecord);
router.get('/', authenticateToken, authoriseRoles('Manager'), maintenanceController.getAllMaintenanceRecords);
router.get('/:id', authenticateToken, authoriseRoles('Manager'), maintenanceController.getMaintenanceRecordById);
router.put('/:id', authenticateToken, authoriseRoles('Manager'), maintenanceController.updateMaintenanceRecord);
router.delete('/:id', authenticateToken, authoriseRoles('Manager'), maintenanceController.deleteMaintenanceRecord);

module.exports = router;