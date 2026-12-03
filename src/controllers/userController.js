const userService = require('../services/userService');

const {
    validateEntityId
} = require('../validators/entityValidator');

const {
    validatePagination,
    validateHistoryQuery
} = require('../validators/queryValidator');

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

async function getLibrary(req, res) {
    const userId = validateEntityId(
        req.params.id,
        'user ID'
    );

    const filters = validatePagination(req.query);

    const library = await userService.getLibrary(
        userId,
        filters
    );

    res.status(200).json(library);
}

async function getOrderHistory(req, res) {
    const userId = validateEntityId(
        req.params.id,
        'user ID'
    );

    const filters = validateHistoryQuery(req.query);

    const orders = await userService.getOrderHistory(
        userId,
        filters
    );

    res.status(200).json(orders);
}

module.exports = {
    deactivateUser,
    getLibrary,
    getOrderHistory
};