const db = require('../config/database');
const jwt = require('jsonwebtoken');

//verify authentication token validity
async function authenticateToken(request, response, next) {
    const authenticationHeader = request.headers.authorization;

    //reject requests with an empty bearer token
    if (typeof authenticationHeader !== 'string' || !authenticationHeader.startsWith('Bearer ') || !authenticationHeader.slice(7).trim()) {
        return response.status(401).json({ 
            message: 'Authentication token required. Please sign in.' 
        });
    }

    //stop athentication if the token signing secret is absent
    if (!process.env.JWT_SECRET) {
        return response.status(500).json({ 
            message: 'Authentication has not been configured.'
        });
    }

    let decoded;

    try {
        //verify the token's signature and expiry
        decoded = jwt.verify(authenticationHeader.slice(7).trim(), process.env.JWT_SECRET, { algorithms: ['HS256'] });

        //reject tokens containing invalid user, role, or security values
        if (!Number.isSafeInteger(decoded.userId) || decoded.userId <= 0 ||
            !['Manager', 'Driver'].includes(decoded.role) ||
            !Number.isSafeInteger(decoded.securityVersion ?? 0) || (decoded.securityVersion ?? 0) < 0) {
            throw new Error('Invalid token claims.');
        }
    } 
    catch {
        return response.status(401).json({ 
            message: 'Invalid or expired authentication token.' 
        });
    }
    try {
        //retrieve the account's current security version and role
        const [rows] = await db.execute(
            `SELECT u.securityVersion,
            EXISTS(SELECT 1 FROM Driver d WHERE d.userId = u.userId) AS hasDriver,
            EXISTS(SELECT 1 FROM Manager m WHERE m.userId = u.userId) AS hasManager
            FROM User u 
            WHERE u.userId = ?`, 
            [decoded.userId]
        );

        const account = rows[0];
        const hasRole = account && (decoded.role === 'Manager' ? Number(account.hasManager) : Number(account.hasDriver));

        if (!account || !hasRole || Number(account.securityVersion) !== (decoded.securityVersion ?? 0)) {
            return response.status(401).json({ 
                message: 'Your session has ended. Sign in again.' 
            });
        }

        //attach the verified user's for later middleware and controllers
        request.user = { userId: decoded.userId, role: decoded.role, securityVersion: Number(account.securityVersion) };
    } 
    catch (error) {
        console.error('Unable to check authentication session:', error);
        return response.status(503).json({ 
            message: 'Unable to verify your session. Try again shortly.' 
        });
    }

    return next();
}

//allow access to website funtionality only if the authenticated user has a permitted role
function authoriseRoles(...allowed_roles) {
    return (request, response, next) => {
        if (!request.user) {
            return response.status(401).json({ 
                message: 'Authentication is required.' 
            });
        }

        if (!allowed_roles.includes(request.user.role)) {
            return response.status(403).json({ 
                message: 'You do not have permission to perform this action.' 
            });
        }
        
        return next();
    };
}

module.exports = { authenticateToken, authoriseRoles };
