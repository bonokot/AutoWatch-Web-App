const managerRoles = ['MANAGER'];
const knownRoles = [...managerRoles, 'DRIVER'];

//standardise role names for consistent comparisons
function normaliseRole(role) {
    return typeof role === 'string' ? role.trim().toUpperCase() : '';
}

//remove the stored authentication token and user details
function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
}

//read the stored session and reject missing, malformed or unsupported account details
function readSession() {
    try {
        const token = localStorage.getItem('token');
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        const role = normaliseRole(user?.role);
        if (!token || !user || !knownRoles.includes(role)) return null;
        return { token, user, role };
    } catch {
        return null;
    }
}

//select the home page associated with the user's role
function getHomePath(role) {
    const userRole = normaliseRole(role);
    if (managerRoles.includes(userRole)) return '/dashboard';
    if (userRole === 'DRIVER') return '/fleet';
    return '/unauthorised';
}

export { managerRoles, normaliseRole, clearSession, readSession, getHomePath };
