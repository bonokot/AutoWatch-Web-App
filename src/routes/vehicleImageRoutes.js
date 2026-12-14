const express = require('express');
const { authenticateToken, authoriseRoles } = require('../middleware/authenticationMiddleware');
//preserve the vehicle ID parameter supplied by the parent router
const router = express.Router({ mergeParams: true });
const controller = require('../controllers/vehicleImageController');

//require auth token for all vehicle image requests
router.use(authenticateToken);
router.get('/', controller.getImage);
//restrict image uploads to managers
router.put('/', authoriseRoles('Manager'),
    express.raw({ type: ['image/jpeg', 'image/png', 'image/webp', 'application/octet-stream'], limit: '2mb', inflate: false }),
    controller.saveImage);
router.delete('/', authoriseRoles('Manager'), controller.deleteImage);

router.use((error, req, res, next) => {
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'The photo must be 2 MB or smaller.' });
    if (error.status === 415) return res.status(415).json({ message: 'Unsupported upload encoding.' });
    next(error);
});

module.exports = router;