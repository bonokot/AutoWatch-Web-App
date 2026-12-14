const express = require('express');
const userController = require('../controllers/userController');
const { authenticateToken, authoriseRoles } = require('../middleware/authenticationMiddleware');
const router = express.Router();

//restrict user management functions to the fleet manager 
router.post('/', authenticateToken, authoriseRoles('Manager'), userController.registerUser);
router.get('/', authenticateToken, authoriseRoles('Manager'), userController.getAllUsers);
router.get('/:id', authenticateToken, authoriseRoles('Manager'), userController.getUserById);
router.put('/:id', authenticateToken, authoriseRoles('Manager'), userController.updateUser);
router.delete('/:id', authenticateToken, authoriseRoles('Manager'), userController.deleteUser);

module.exports = router;