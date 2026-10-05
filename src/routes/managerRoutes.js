const managerController = require('../controllers/managerController');
const express = require('express');
const router = express.Router();

router.post('/', managerController.registerManager);
router.get('/', managerController.getAllManagers);
router.get('/:id', managerController.getManagerById);
router.delete('/:id', managerController.deleteManager);

module.exports = router;