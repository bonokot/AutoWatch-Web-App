//import middleware, express, and the route modules
const express = require('express');
const cors = require('cors');
const userRoutes = require('./routes/userRoutes');
const driverRoutes = require('./routes/driverRoutes');
const managerRoutes = require('./routes/managerRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');
const tripRoutes = require('./routes/tripRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const authenticationRoutes = require('./routes/authenticationRoutes');
const { authenticateToken, authoriseRoles } = require('./middleware/authenticationMiddleware');

//dynamically import and run ES module router
function loadRouter(modulePath) {
    return async (req, res, next) => {
        try {
            const { default: router } = await import(modulePath);
            return router(req, res, next);
        } catch (error) { 
            next(error); 
        }
    };
}

//create the express app, enable cors and parse JSON request bodies
const app = express();
app.use(cors());
app.use(express.json());
//check that the server is running
app.get('/', (req, res) => res.json({ message: 'The Auto Watch API is running...' }));

//mount each route to its APi prefix
app.use('/autoWatchApi/users', userRoutes);
app.use('/autoWatchApi/drivers', driverRoutes);
app.use('/autoWatchApi/vehicles', vehicleRoutes);
app.use('/autoWatchApi/managers', managerRoutes);
//restrict allocation routes to authenticated managers
app.use('/autoWatchApi/maintenance', maintenanceRoutes);
app.use('/autoWatchApi/trips', tripRoutes);
app.use('/autoWatchApi/bookings', bookingRoutes);
app.use('/autoWatchApi/auth', authenticationRoutes);
//load the account router and forward import errors
app.use('/autoWatchApi/account', async (request, response, next) => {
    try {
        const { default: accountRouter } = await import('./accountSettings/accountRoutes.js');
        return accountRouter(request, response, next);
    } catch (error) {
        return next(error);
    }
});

module.exports = app;