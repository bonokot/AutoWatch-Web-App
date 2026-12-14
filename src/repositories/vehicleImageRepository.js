const db = require('../config/database');

//fetch the specific vehicles image from the database
async function getImage(vehicleId) {
    const [rows] = await db.execute(
        `SELECT imageData, imageMimeType 
        FROM Vehicle 
        WHERE vehicleId = ?`, 
        [vehicleId]);

    return rows[0];
}

//check if a vehicle exists using its ID
async function vehicleExists(vehicleId) {
    const [rows] = await db.execute(
        `SELECT vehicleId 
        FROM Vehicle 
        WHERE vehicleId = ?`, 
        [vehicleId]
    );

    return rows.length > 0;
}

//save the image to the database after uplaod
async function saveImage(vehicleId, data, mimeType) {
    const [result] = await db.execute(
        `UPDATE Vehicle 
        SET imageData = ?, imageMimeType = ? 
        WHERE vehicleId = ?`,
        [data, mimeType, vehicleId]);

    return result.affectedRows;
}

module.exports = { getImage, vehicleExists, saveImage };