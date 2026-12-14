const express = require('express');
const authenticationController = require('../controllers/authenticationController');

const router = express.Router();

//route login request to the authentication controller
router.post('/login', authenticationController.login);

module.exports = router;