const service = require('../services/vehicleImageService');

//return known request errors and log unexpected failures
function sendError(res, error) {
    if (!error.status) console.error('Vehicle image request failed:', error);

    res.status(error.status || 500).json({ 
        message: error.status ? error.message : 'Unable to process the vehicle photo.' 
    });
}

//retrieve the selected vehicle's image and send its binary data 
async function getImage(req, res) {
    try {
        const image = await service.getImage(req.params.id);
        //set the image MIME type, diable caching, and prevent content-type guessing
        res.set({
            'Content-Type': image.imageMimeType,
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff',
        });
        res.send(image.imageData);
    } 
    catch(error) { 
        sendError(res, error); 
    }
}

//pass th euploaded binary data to the service
async function saveImage(req, res) {
    try {
        await service.saveImage(req.params.id, req.body);

        res.json({ 
            message: 'Vehicle photo saved.' 
        });
    } 
    catch(error) { 
        sendError(res, error); 
    }
}

//remove the slected vehicles image
async function deleteImage(req, res) {
    try {
        await service.deleteImage(req.params.id);
        res.json({ message: 'Vehicle photo removed.' });
    } 
    catch(error) { 
        sendError(res, error); 
    }
}

module.exports = { getImage, saveImage, deleteImage };