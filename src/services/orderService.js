const db = require('../config/database');
const AppError = require('../errors/AppError');
const repository = require('../repositories/orderRepository');

async function ensureActiveUser(trx, userId) {
    const user = await repository.findUserForUpdate(
        trx,
        userId
    );

    if (!user) {
        throw new AppError('User not found', 404);
    }

    if (user.deleted_at !== null) {
        throw new AppError('User account is deactivated', 409);
    }

    return user;
}

async function createOrder(userId, gameIds) {
    return db.transaction(async (trx) => {

        // 1. Validate and lock the user
        await ensureActiveUser(trx, userId);

        // 2. Find requested games
        const games = await repository.findGames(
            trx,
            gameIds
        );

        if (games.length !== gameIds.length) {
            throw new AppError(
                'One or more games were not found',
                404
            );
        }

        // 3. Check game availability
        if (games.some(game => !game.is_active)) {
            throw new AppError(
                'One or more games are unavailable',
                409
            );
        }

        // 4. Check the user's library
        const ownedGames = await repository.findOwnedGames(
            trx,
            userId,
            gameIds
        );

        if (ownedGames.length > 0) {
            throw new AppError(
                'User already owns one or more games',
                409
            );
        }

        // 5. Create an order
        const order = await repository.insertOrder(
            trx,
            userId
        );

        // 6. Create order items
        const items = await repository.insertOrderItems(
            trx,
            order.id,
            games
        );

        // 7. Calculate total amount
        const total = await repository.getOrderTotal(
            trx,
            order.id
        );

        return {
            ...order,
            items,
            total_amount: total
        };
    });
}

module.exports = {
    createOrder
};