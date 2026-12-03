const db = require('../config/database');
const AppError = require('../errors/AppError');
const repository = require('../repositories/userRepository');

async function ensureActiveUser(trx, userId) {
    const user = await repository.findUserForUpdate(
        trx,
        userId
    );

    if (!user) {
        throw new AppError('User not found', 404);
    }

    if (user.deleted_at !== null) {
        throw new AppError(
            'User account is deactivated',
            409
        );
    }

    return user;
}

async function deactivateUser(userId) {
    return db.transaction(async (trx) => {

        await ensureActiveUser(trx, userId);

        const user = await repository.deactivateUser(
            trx,
            userId
        );

        if (!user) {
            throw new AppError(
                'User could not be deactivated',
                409
            );
        }

        return user;
    });
}

async function checkReadableUser(userId) {
    const user = await repository.findActiveUser(userId);

    if (!user) {
        throw new AppError('Active user not found', 404);
    }

    return user;
}

async function getLibrary(userId, filters) {
    await checkReadableUser(userId);

    const items = await repository.getLibrary(
        userId,
        filters
    );

    return {
        items,
        limit: filters.limit,
        offset: filters.offset
    };
}

async function getOrderHistory(userId, filters) {
    await checkReadableUser(userId);

    const items = await repository.getOrderHistory(
        userId,
        filters
    );

    return {
        items,
        limit: filters.limit,
        offset: filters.offset
    };
}

module.exports = {
    ensureActiveUser,
    deactivateUser,
    getLibrary,
    getOrderHistory
};