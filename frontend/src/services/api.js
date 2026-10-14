//This class helps us in avoiding the redundancy of writing code to fetch data from the API

const API_BASE_URL = 'http://localhost:8080/autoWatchApi';

async function request(endpoint, options = {}) {
    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        }
    );

    const data = await response.json();

    if(!response.ok) {
        throw new Error(data.message || 'An error occured when getting the response.');
    }

    return data;
}

export const api = {
    get: (endpoint) => request(endpoint),
    post: (endpoint, data) => request(endpoint, {method: 'POST', body: JSON.stringify(data)}),
    put: (endpoint, data) => request(endpoint, {method: 'PUT', body: JSON.stringify(data)}),
    delete: (endpoint) => request(endpoint, {method: 'DELETE'})
};