const bcrypt = require('bcrypt');
const accountRepo = require('./accountRepository.js');

//throw a request error carrying the HTTP status expected by the controller
function fail(message, statusCode = 400) {
    throw Object.assign(new Error(message), { statusCode });
}

//require a request object containing only the fields permitted for this operation
function fields(body, allowed) {
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        Object.keys(body).some((key) => !allowed.includes(key))) {
        fail('The request contains unsupported account fields.');
    }
}

//validate required text, enforce its length limit and remove surrounding spaces
function requiredText(value, label, maximum = 255) {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > maximum) {
        fail(`${label} is required and must contain no more than ${maximum} characters.`);
    }

    return value.trim();
}

//check that the value is a real YYYY-MM-DD date within the supported database range
function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const date = new Date(`${value}T00:00:00Z`);

    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && value >= '1000-01-01';
}

//retrieve the driver's account and return a not-found error if it does not exist
async function getAccount(userId) {
    const account = await accountRepo.getAccount(userId);

    if (!account) {
        fail('Driver account could not be found.', 404);
    }

    return account;
}

//reject a session whose security version no longer matches the account
function assertSession(user, securityVersion) {
    if (Number(user.securityVersion) !== Number(securityVersion)) {
        fail('Your session has ended. Sign in again.', 401);
    }
}

//verify the supplied current password against the stored bcrypt hash
async function verifyPasssword(password, user) {
    if (typeof password !== 'string' || !password || password.length > 4096 ||
        !await bcrypt.compare(password, user.userPassword)) {
        fail('The current password is incorrect.', 403);
    }
}

//validate contact details and update them within a locked account transaction
async function updateProfile(userId, securityVersion, body) {
    fields(body, ['firstName', 'lastName', 'email', 'phoneNumber', 'currentPassword']);

    const values = {
        firstName: requiredText(body.firstName, 'First name'),
        lastName: requiredText(body.lastName, 'Last name'),
        email: requiredText(body.email, 'Email address', 254),
        phoneNumber: body.phoneNumber == null || body.phoneNumber === '' ? null : requiredText(body.phoneNumber, 'Phone number', 32)
    };

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
        fail('Enter a valid email address.');
    }

    return accountRepo.withAccount(userId, async (user, connection) => {
        assertSession(user, securityVersion);
        //require the current password when changing the email address
        if (values.email.toLowerCase() !== user.email.toLowerCase()) {
            await verifyPasssword(body.currentPassword, user);
        }
        return accountRepo.updateProfile(connection, userId, values);
    });
}

//validate licence details and save them after confirming the session is still valid
async function updateLicence(userId, securityVersion, body) {
    fields(body, ['licenceNumber', 'licenceType', 'licenceExpiry']);
    const values = {
        licenceNumber: requiredText(body.licenceNumber, 'Licence number'),
        licenceType: requiredText(body.licenceType, 'Licence type', 64),
        licenceExpiry: body.licenceExpiry
    };

    if (!validDate(values.licenceExpiry)) {
        fail('Enter a valid licence expiry date.');
    }

    return accountRepo.withAccount(userId, async (user, connection) => {
        assertSession(user, securityVersion);
        return accountRepo.updateLicence(connection, userId, values);
    });
}

//validate and replace the password within a locked account transaction
async function changePassword(userId, securityVersion, body) {
    fields(body, ['currentPassword', 'newPassword', 'confirmPassword']);

    const password = body.newPassword;

    //require at least 12 characters, enforce bcrypt's 72-byte limit and check password confirmation
    if (typeof password !== 'string' || [...password].length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
        fail('Use a password of at least 12 characters and no more than 72 UTF-8 bytes.');
    }
    if (password !== body.confirmPassword) {
        fail('The new passwords do not match.');
    }

    return accountRepo.withAccount(userId, async (user, connection) => {
        assertSession(user, securityVersion);
        await verifyPasssword(body.currentPassword, user);

        //prevent reuse of the current password
        if (await bcrypt.compare(password, user.userPassword)) {
            fail('Choose a password different from your current password.');
        }

        //hash the new password before saving it
        const passwordHash = await bcrypt.hash(password, 10);
        await accountRepo.updatePassword(connection, userId, passwordHash);
    });
}

module.exports = {getAccount, updateProfile, updateLicence, changePassword};
