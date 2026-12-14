const authenticationService = require('../services/authenticationService');

//handle login requests
async function login (req, res) {
    const { email, password } = req.body;

    ///reject invalid login credentials
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
        return res.status(400).json({ 
            message: 'Your email and password are required for login.' 
        });
    }

    try {
        //authenticate the supplied crdentials
        const result = await authenticationService.login(email.trim(), password);
        return res.json({ 
            message: 'User successfully logged in.', 
            data: result 
        });
    } catch (error) {
        //map invalid request to 401
        if (error.message === 'You have provided an invalid email or password.') {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }
        //map missing roles to 403
        if (error.message === 'This account has no user role assigned.') {
            return res.status(403).json({ message: error.message });
        }
        //map other failures to 500
        return res.status(500).json({ message: 'Unable to log in. Please try again later.' });
    }
}

module.exports = {login};