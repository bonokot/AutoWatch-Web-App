const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const driverRepo = require('../repositories/driverRepository');
const userRepo = require('../repositories/userRepository');
const managerRepo = require('../repositories/managerRepository');

//authenticate the user and return a signed token
async function login(email, password) {
    if(!email || !password) {
        throw new Error("Your email and password are required fields.");
    }

    //check if the user assiociated with the email exists
    const user = await userRepo.getUserByEmail(email);

    if(!user) {
        throw new Error('You have provided an invalid email or password.');
    }
    
    const passwordHash = user.userPassword;

    //reject login for accounts that do not have a stored password hash
    if(!passwordHash) {
        throw new Error('Unable to authenticate this account.');
    }

    //compare the supplied password with the stored, hashed password to see if they match
    const passwordMatches = await bcrypt.compare(password, passwordHash);

    if(!passwordMatches) {
        throw new Error('You have provided an invalid email or password.');
    }

    const userId = user.userId;
    //retrieve manager and driver record to determine role membership
    const [manager, driver] = await Promise.all([managerRepo.getManagerById(userId), driverRepo.getDriverById(userId)]);

    let role;

    if(manager) {
        role = 'Manager';
    }
    else if(driver) {
        role = 'Driver';
    }
    else {
        throw new Error('This account has no user role assigned.')
    }

    //reuire a signing secret before generating an auth token
    if(!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured.')
    }

    const token = jwt.sign({userId, role , securityVersion: Number(user.securityVersion || 0)}, process.env.JWT_SECRET, {expiresIn:process.env.JWT_EXPIRES_IN || '8h'});

    //return token and profile details
    return {
        token,
        user: {
            userId,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role
        }
    };
}

module.exports = {login};