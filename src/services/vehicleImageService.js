const repo = require('../repositories/vehicleImageRepository');

//limit image upload size to 2MB
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

//throw an error carrying the HTTP status to return to the client
function fail(message, status) {
    const error = new Error(message);
    error.status = status;
    throw error;
}

//validate the vehicle ID as a positive, safe integer
function validId(value) {
    if(!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
        fail('Invalid vehicle ID.', 400);
    }
    
    return Number(value);
}

//identify supported image formats from their binary signatures
function imageType(data) {

    //ensure binary upload body is not empty
    if(!Buffer.isBuffer(data) || !data.length) {
        fail('Choose a vehicle photo.', 400);
    }

    //reject image data that is larger than the specified limit
    if(data.length > MAX_IMAGE_BYTES) {
        fail('The photo must be 2 MB or smaller.', 413);
    }

    //recognise the opening bytes used by jpeg files
    if(data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
        return 'image/jpeg';
    }

    //recognise the eight-byte png file signature
    if(data.length > 8 && data.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) {
        return 'image/png';
    }
    
    //recognise webp files by their WEBP and RIFF identifiers
    if (data.length > 12 && data.toString('ascii', 0, 4) === 'RIFF'
        && data.toString('ascii', 8, 12) === 'WEBP') 
    {
        return 'image/webp';
    }

    //reject uploads without a recognised image signature
    fail('Only JPEG, PNG and WebP photos are supported.', 415);
}

//validate the vehicle ID and retrieve its image
async function getImage(id) {
    const row = await repo.getImage(validId(id));

    if(!row || !row.imageData) {
        fail('No photo is available for this vehicle.', 404);
    }

    return row;
}

//validate the vehicle ID, upload size and image signature before saving
async function saveImage(id, data) {
    const vehicleId = validId(id);
    const mimeType = imageType(data);

    //confirm that the vehiclce exists before saving the image
    if(!await repo.vehicleExists(vehicleId)) {
        fail('This vehicle does not exist.', 404);
    }

    //handle a vehicle disappearing between the existing check and the update
    if(!await repo.saveImage(vehicleId, data, mimeType)) {
        fail('This vehicle does not exist.', 404);
    }
}

//validate the vehicle ID and delete its image
async function deleteImage(id) {
    const vehicleId = validId(id);

    if(!await repo.vehicleExists(vehicleId)) {
        fail('This vehicle does not exist.', 404);
    }
    
    //remove the image by setting its binary data and MIME to null 
    await repo.saveImage(vehicleId, null, null);
}

module.exports = { getImage, saveImage, deleteImage };