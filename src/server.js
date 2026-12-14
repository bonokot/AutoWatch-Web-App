//load the environment variable before importing the application and databse
require('dotenv').config();
const app = require('./app');
const db = require('./config/database')
const PORT = process.env.PORT || 8080;

//before starting the server, check the database connection
async function runServer() {
    try {
        //test the connection and return it to the pool
        const connection = await db.getConnection();
        console.log('Database successfully connected...');
        connection.release();

        //listen to HTTP requests
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}...`);
        });
    }
    catch (error) {
        //report failure if connection can't be established
        console.error('Failed to connect to database: ', error.message);
    }
}

runServer();
