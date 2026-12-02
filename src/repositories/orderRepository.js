async function findUserForUpdate(trx, userId) {
    return trx('users')
        .where('id', userId)
        .forUpdate()
        .first();
}

async function findGames(trx, gameIds) {
    return trx('games')
        .whereIn('id', gameIds)
        .orderBy('id')
        .forShare();
}

async function findOwnedGames(trx, userId, gameIds) {
    return trx('library_entries')
        .where('user_id', userId)
        .whereIn('game_id', gameIds)
        .select('game_id');
}

async function insertOrder(trx, userId) {
    const [order] = await trx('orders')
        .insert({
            user_id: userId,
            status: 'pending'
        })
        .returning('*');

    return order;
}

async function insertOrderItems(trx, orderId, games) {
    const items = games.map(game => ({
        order_id: orderId,
        game_id: game.id,
        unit_price: game.price
    }));

    return trx('order_items')
        .insert(items)
        .returning('*');
}

async function getOrderTotal(trx, orderId) {
    const result = await trx('order_items')
        .where('order_id', orderId)
        .sum({ total: 'unit_price' })
        .first();

    return result.total;
}

async function findOrder(trx, orderId) {
    return trx('orders')
        .where('id', orderId)
        .first();
}

async function findOrderForUpdate(trx, orderId) {
    return trx('orders')
        .where('id', orderId)
        .forUpdate()
        .first();
}

async function findOrderItems(trx, orderId) {
    return trx('order_items')
        .where('order_id', orderId)
        .select('*');
}

async function insertPayment(trx, orderId, amount) {
    const [payment] = await trx('payments')
        .insert({
            order_id: orderId,
            amount
        })
        .returning('*');

    return payment;
}

async function insertLibraryEntries(trx, userId, items) {
    const entries = items.map(item => ({
        user_id: userId,
        game_id: item.game_id
    }));

    return trx('library_entries')
        .insert(entries)
        .returning('*');
}

async function updateOrderStatus(trx, orderId, status) {
    const [order] = await trx('orders')
        .where('id', orderId)
        .where('status', 'pending')
        .update({ status })
        .returning('*');

    return order;
}

module.exports = {
    findUserForUpdate,
    findGames,
    findOwnedGames,
    insertOrder,
    insertOrderItems,
    getOrderTotal,
    findOrder,
    findOrderForUpdate,
    findOrderItems,
    insertPayment,
    insertLibraryEntries,
    updateOrderStatus
};