//the client returns parsed JSON directly, matching the existing frontend contract
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/autoWatchApi').replace(/\/$/, '');

//send an API request with the stored token and parse any JSON response
async function request(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });
    const contentType = response.headers.get('content-type');
    const data = response.status !== 204 && contentType?.includes('application/json')
        ? await response.json() : null;

    //preserve the server message, response status and error data for callers
    if (!response.ok) {
        const error = new Error(data?.message || `The request failed (${response.status}).`);
        error.status = response.status;
        error.data = data;
        throw error;
    }

    return data;
}

//provide shared methods for JSON-based API operations
const api = {
    get: (endpoint) => request(endpoint),
    post: (endpoint, data) => request(endpoint, { method: 'POST', body: JSON.stringify(data) }),
    put: (endpoint, data) => request(endpoint, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (endpoint) => request(endpoint, { method: 'DELETE' }),
    patch: (endpoint, data) => request(endpoint, { method: 'PATCH', body: JSON.stringify(data) }),
};

export { api };