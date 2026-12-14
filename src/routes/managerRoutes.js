const managerController = require('../controllers/managerController');
const express = require('express');
const router = express.Router();
const {authenticateToken, authoriseRoles} = require('../middleware/authenticationMiddleware');

//allow only fleet managers to have access to manger-related routes
router.post('/', authenticateToken, authoriseRoles('Manager'), managerController.registerManager);
router.get('/', authenticateToken, authoriseRoles('Manager'), managerController.getAllManagers);
router.get('/:id', authenticateToken, authoriseRoles('Manager'), managerController.getManagerById);
router.delete('/:id', authenticateToken, authoriseRoles('Manager'), managerController.deleteManager);

module.exports = router;