const accountService = require('./accountService.js');

//return known request errors and log unexpected failures
function sendError(res, error) {
    if (!error.statusCode) {
        console.error('Account settings failed:', error);
    }

    return res.status(error.statusCode || 500).json({
        message: error.statusCode ? error.message : 'Unable to update account settings.'
    });
}

//return the authenticated driver's profile and licence details
async function getAccount (req, res) {
    try {
        return res.json({ 
            data: await accountService.getAccount(req.user.userId) 
        });
    } 
    catch (error) { 
        return sendError(res, error); 
    }
};

//submit the driver's profile changes and return the updated account
async function updateProfile (req, res) {
    try {
        const account = await accountService.updateProfile(req.user.userId, req.user.securityVersion, req.body);

        return res.json({ 
            message: 'Profile details updated.', 
            data: account 
        });
    } catch (error) { 
        return sendError(res, error); 
    }
};

//submit the driver's licence changes and return the updated account
async function updateLicence (req, res) {
    try {
        const account = await accountService.updateLicence(req.user.userId, req.user.securityVersion, req.body);
        return res.json({ 
            message: 'Licence details updated.', 
            data: account 
        });
    } catch (error) { 
        return sendError(res, error); 
    }
};

//change the driver's password and require them to sign in again
async function changePassword (req, res) {
    try {
        await accountService.changePassword(req.user.userId, req.user.securityVersion, req.body);
        return res.json({ 
            message: 'Password changed. Sign in again with your new password.' 
        });
    } catch (error) { 
        return sendError(res, error); 
    }
};

module.exports = {getAccount, updateProfile, updateLicence, changePassword};