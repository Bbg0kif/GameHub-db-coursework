const AppError = require('../errors/AppError');

function isValidId(value) {
    return Number.isInteger(value)
        && value > 0
        && value <= 2147483647;
}

function validateCreateOrder(data) {
    const { userId, gameIds } = data || {};

    if (!isValidId(userId)) {
        throw new AppError(
            'userId must be a positive integer',
            400
        );
    }

    if (!Array.isArray(gameIds) || gameIds.length === 0) {
        throw new AppError(
            'gameIds must be a non-empty array',
            400
        );
    }

    if (gameIds.length > 100) {
        throw new AppError(
            'An order cannot contain more than 100 games',
            400
        );
    }

    if (!gameIds.every(isValidId)) {
        throw new AppError(
            'All game IDs must be positive integers',
            400
        );
    }

    if (new Set(gameIds).size !== gameIds.length) {
        throw new AppError(
            'Duplicate games are not allowed',
            400
        );
    }

    return { userId, gameIds };
}

function validateOrderId(value) {
    if (typeof value !== 'string' || !/^[0-9]+$/.test(value)) {
        throw new AppError('Invalid order ID', 400);
    }

    const orderId = Number(value);

    if (!isValidId(orderId)) {
        throw new AppError('Invalid order ID', 400);
    }

    return orderId;
}

module.exports = {
    validateCreateOrder,
    validateOrderId
};