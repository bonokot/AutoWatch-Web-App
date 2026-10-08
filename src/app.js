const express = require('express');
const userRoutes = require('./routes/userRoutes');
const driverRoutes = require('./routes/driverRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const managerRoutes = require('./routes/managerRoutes');
const allocationRoutes = require('./routes/allocationRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');
const tripRoutes = require('./routes/tripRoutes');

const app = express();
app.use(express.json());
app.get('/', (req, res) =>{
    res.json({message: 'The Auto Watch API is running...'});
});

app.use('/autoWatchApi/users', userRoutes);
app.use('/autoWatchApi/drivers', driverRoutes);
app.use('/autoWatchApi/vehicles', vehicleRoutes);
app.use('/autoWatchApi/managers', managerRoutes);
app.use('/autoWatchApi/allocations', allocationRoutes);
app.use('/autoWatchApi/maintenances', maintenanceRoutes);
app.use('/autoWatchApi/trips', tripRoutes);

module.exports = app;