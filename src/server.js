require('dotenv').config();
const app = require('./app');
const db = require('./config/database')
const PORT = process.env.PORT || 8080;

async function runServer() {
    try {
        //check database connection
        const connection = await db.getConnection();
        console.log('Database successfully connected...');
        connection.release();

        //connect server to app
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}...`);
        });
    }
    catch (error) {
        console.error('Failed to connect to database: ', error.message);
    }
}

runServer();
