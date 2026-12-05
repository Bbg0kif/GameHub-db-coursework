const AppError = require('../errors/AppError');

function readInteger(value, name, min, max, fallback) {
    if (value === undefined) {
        return fallback;
    }

    if (
        typeof value !== 'string'
        || !/^\d+$/.test(value)
    ) {
        throw new AppError(`Invalid ${name}`, 400);
    }

    const number = Number(value);

    if (
        !Number.isInteger(number)
        || number < min
        || number > max
    ) {
        throw new AppError(`Invalid ${name}`, 400);
    }

    return number;
}

function validateMinRevenue(value) {
    if (value === undefined) {
        return '0';
    }

    if (
        typeof value !== 'string'
        || !/^\d{1,12}(\.\d{1,2})?$/.test(value)
    ) {
        throw new AppError('Invalid minRevenue', 400);
    }

    return value;
}

function validateTop(value) {
    return readInteger(value, 'top', 1, 20, 3);
}

function validateMinOrders(value) {
    return readInteger(
        value,
        'minOrders',
        0,
        2147483647,
        0
    );
}

module.exports = {
    validateMinRevenue,
    validateTop,
    validateMinOrders
};