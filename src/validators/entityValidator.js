const AppError = require('../errors/AppError');

function validateEntityId(value, label = 'Entity ID') {
    if (
        typeof value !== 'string'
        || !/^[0-9]+$/.test(value)
    ) {
        throw new AppError(`Invalid ${label}`, 400);
    }

    const id = Number(value);

    if (
        !Number.isInteger(id)
        || id <= 0
        || id > 2147483647
    ) {
        throw new AppError(`Invalid ${label}`, 400);
    }

    return id;
}

module.exports = {
    validateEntityId
};