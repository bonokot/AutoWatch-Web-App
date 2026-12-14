const tripContoller = require('../controllers/tripController');
const express = require('express');
const router = express.Router();
const {authenticateToken, authoriseRoles} = require('../middleware/authenticationMiddleware');

//load the trip completion router before handling manual trip operations
router.use((request, response, next) => {
    import('../tripCompletion/tripRoutes.js')
        .then(({ default: tripRouter }) => {
            tripRouter(request, response, next);
        })
        .catch(next);
});

//restrict the manual trip routes below to authenticated managers
router.use(authenticateToken, authoriseRoles('Manager'));

router.post('/', authenticateToken, tripContoller.createTrip);
router.get('/', authenticateToken, authoriseRoles('Manager'), tripContoller.getAllTrips);
router.get('/:id', authenticateToken, tripContoller.getTripById);
router.put('/:id', authenticateToken, tripContoller.updateTrip);
router.delete('/:id', authenticateToken, authoriseRoles('Manager'), tripContoller.deleteTrip);

module.exports = router;