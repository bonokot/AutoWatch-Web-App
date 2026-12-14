const express = require('express');
const authenticationMiddleware = require('../middleware/authenticationMiddleware.js');
const accountController = require('./accountController.js');

const { authenticateToken, authoriseRoles } = authenticationMiddleware;
const router = express.Router();

//restrict account settings to authenticated drivers
router.use(authenticateToken, authoriseRoles('Driver'));
//prevent browsers and intermediaries from caching account responses
router.use((request, response, next) => { response.set('Cache-Control', 'no-store'); next(); });
router.get('/', accountController.getAccount);
router.put('/profile', accountController.updateProfile);
router.put('/licence', accountController.updateLicence);
router.put('/password', accountController.changePassword);

module.exports = router;