const mysql = require('mysql2/promise');
require('dotenv').config();

//create a reusable MySQL connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    //queue requests should all 10 connections be occupied
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool;