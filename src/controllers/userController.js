const userService = require('../services/userService');

const {
    validateEntityId
} = require('../validators/entityValidator');

async function deactivateUser(req, res) {
    const userId = validateEntityId(
        req.params.id,
        'user ID'
    );

    const user = await userService.deactivateUser(
        userId
    );

    res.status(200).json({
        message: 'User account deactivated',
        user
    });
}

module.exports = {
    deactivateUser
};