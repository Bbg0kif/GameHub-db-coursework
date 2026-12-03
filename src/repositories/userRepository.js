const db = require('../config/database');

async function findUserForUpdate(trx, userId) {
    return trx('users')
        .where('id', userId)
        .forUpdate()
        .first();
}

async function deactivateUser(trx, userId) {
    const [user] = await trx('users')
        .where('id', userId)
        .whereNull('deleted_at')
        .update({
            deleted_at: trx.fn.now()
        })
        .returning([
            'id',
            'username',
            'deleted_at'
        ]);

    return user;
}

async function findActiveUser(userId) {
    return db('users')
        .where('id', userId)
        .whereNull('deleted_at')
        .first();
}

async function getLibrary(userId, filters) {
    return db('library_entries as le')
        .join('games as g', 'le.game_id', 'g.id')
        .join('developers as d', 'g.developer_id', 'd.id')
        .where('le.user_id', userId)
        .select(
            'g.id as game_id',
            'g.title',
            'g.is_active',
            'd.name as developer',
            'le.acquired_at'
        )
        .orderBy('g.title', 'asc')
        .orderBy('g.id', 'asc')
        .limit(filters.limit)
        .offset(filters.offset);
}

async function getOrderHistory(userId, filters) {
    const query = db('orders as o')
        .leftJoin(
            'order_items as oi',
            'o.id',
            'oi.order_id'
        )
        .leftJoin(
            'payments as p',
            'o.id',
            'p.order_id'
        )
        .where('o.user_id', userId)
        .select(
            'o.id',
            'o.status',
            'o.created_at',
            'p.amount as payment_amount',
            'p.paid_at'
        )
        .select(
            db.raw(
                'COALESCE(SUM(oi.unit_price), 0.00) AS total_amount'
            )
        )
        .groupBy(
            'o.id',
            'o.status',
            'o.created_at',
            'p.amount',
            'p.paid_at'
        );

    if (filters.status !== undefined) {
        query.where('o.status', filters.status);
    }

    return query
        .orderBy('o.created_at', 'desc')
        .orderBy('o.id', 'desc')
        .limit(filters.limit)
        .offset(filters.offset);
}

module.exports = {
    findUserForUpdate,
    deactivateUser,
    findActiveUser,
    getLibrary,
    getOrderHistory
};