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

async function payOrder(orderId) {
    return db.transaction(async (trx) => {

        // 1. Find the order
        const existingOrder = await repository.findOrder(
            trx,
            orderId
        );

        if (!existingOrder) {
            throw new AppError('Order not found', 404);
        }

        // 2. Lock the user first
        await ensureActiveUser(
            trx,
            existingOrder.user_id
        );

        // 3. Lock and re-read the order
        const order = await repository.findOrderForUpdate(
            trx,
            orderId
        );

        if (!order) {
            throw new AppError('Order not found', 404);
        }

        // 4. Validate current order status
        if (order.status !== 'pending') {
            throw new AppError(
                'Only pending orders can be paid',
                409
            );
        }

        // 5. Find order items
        const items = await repository.findOrderItems(
            trx,
            orderId
        );

        if (items.length === 0) {
            throw new AppError('Order has no items', 409);
        }

        // 6. Check purchased games again
        const gameIds = items.map(item => item.game_id);

        const ownedGames = await repository.findOwnedGames(
            trx,
            order.user_id,
            gameIds
        );

        if (ownedGames.length > 0) {
            throw new AppError(
                'User already owns one or more games',
                409
            );
        }

        // 7. Calculate payment amount
        const total = await repository.getOrderTotal(
            trx,
            orderId
        );

        // 8. Create payment
        const payment = await repository.insertPayment(
            trx,
            orderId,
            total
        );

        // 9. Add games to the library
        const libraryEntries =
            await repository.insertLibraryEntries(
                trx,
                order.user_id,
                items
            );

        // 10. Update order status
        const updatedOrder =
            await repository.updateOrderStatus(
                trx,
                orderId,
                'paid'
            );

        if (!updatedOrder) {
            throw new AppError(
                'Order status could not be updated',
                409
            );
        }

        return {
            ...updatedOrder,
            payment,
            library_entries: libraryEntries
        };
    });
}

async function cancelOrder(orderId) {
    return db.transaction(async (trx) => {

        const existingOrder = await repository.findOrder(
            trx,
            orderId
        );

        if (!existingOrder) {
            throw new AppError('Order not found', 404);
        }

        // Lock the user first
        await ensureActiveUser(
            trx,
            existingOrder.user_id
        );

        // Lock the order
        const order = await repository.findOrderForUpdate(
            trx,
            orderId
        );

        if (!order) {
            throw new AppError('Order not found', 404);
        }

        if (order.status !== 'pending') {
            throw new AppError(
                'Only pending orders can be cancelled',
                409
            );
        }

        const updatedOrder =
            await repository.updateOrderStatus(
                trx,
                orderId,
                'cancelled'
            );

        if (!updatedOrder) {
            throw new AppError(
                'Order status could not be updated',
                409
            );
        }

        return updatedOrder;
    });
}

module.exports = {
    createOrder,
    payOrder,
    cancelOrder
};