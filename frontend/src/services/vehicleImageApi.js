const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/autoWatchApi').replace(/\/$/, '');

//send authenticated vehicle image requests and report unsuccessful responses
async function imageRequest(vehicleId, options = {}) {
    const token = localStorage.getItem('token');
    const response = await fetch(`${baseUrl}/vehicles/${encodeURIComponent(vehicleId)}/image`, {
        ...options,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
    });

    if(!response.ok) {
        const data = await response.json().catch(() => null);
        const error = new Error(data?.message || `Photo request failed (${response.status}).`);
        error.status = response.status;
        throw error;
    }

    return response;
}

//retrieve the vehicle image as binary data with support for request cancellation
export async function fetchVehicleImage(vehicleId, signal) {
    const response = await imageRequest(vehicleId, { signal });
    return response.blob();
}

//check the selected image's size and format before uploading its binary data
export async function uploadVehicleImage(vehicleId, file) {
    if(!file || !file.size) {
        throw new Error('Choose a photo first.');
    }

    if(file.size > 2 * 1024 * 1024) {
        throw new Error('The photo must be 2 MB or smaller.');
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        throw new Error('Choose a JPEG, PNG or WebP photo.');
    }
    
    await imageRequest(vehicleId, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
}

//request removal of the selected vehicle's saved photo
export async function deleteVehicleImage(vehicleId) {
    await imageRequest(vehicleId, { method: 'DELETE' });
}