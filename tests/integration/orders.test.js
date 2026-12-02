const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/database');

const describeDatabase = process.env.RUN_DB_TESTS === '1'
    ? describe
    : describe.skip;

describeDatabase('Order operations', () => {
    let user;
    let games;

    beforeAll(async () => {
        const result = await db.raw(
            'SELECT current_database() AS name'
        );

        if (result.rows[0].name !== 'gamehub_test') {
            throw new Error(
                'Database tests require gamehub_test'
            );
        }
    });

    beforeEach(async () => {
        await db.raw(`
            TRUNCATE TABLE
                reviews,
                library_entries,
                payments,
                order_items,
                orders,
                game_genres,
                games,
                genres,
                developers,
                users
            RESTART IDENTITY
        `);

        [user] = await db('users')
            .insert({
                username: 'test_user',
                email: 'test@example.com'
            })
            .returning('*');

        const [developer] = await db('developers')
            .insert({
                name: 'Test Studio'
            })
            .returning('*');

        games = await db('games')
            .insert([
                {
                    developer_id: developer.id,
                    title: 'Test Game One',
                    price: '100.00'
                },
                {
                    developer_id: developer.id,
                    title: 'Test Game Two',
                    price: '200.00'
                },
                {
                    developer_id: developer.id,
                    title: 'Unavailable Game',
                    price: '50.00',
                    is_active: false
                }
            ])
            .returning('*');
    });

    afterAll(async () => {
        await db.destroy();
    });

    test('creates an order with multiple games', async () => {
        const response = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id, games[1].id]
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.status).toBe('pending');
        expect(response.body.items).toHaveLength(2);
        expect(response.body.total_amount).toBe('300.00');

        const orders = await db('orders');
        const items = await db('order_items');

        expect(orders).toHaveLength(1);
        expect(items).toHaveLength(2);
    });

    test('rejects unavailable games', async () => {
        const response = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id, games[2].id]
            });

        expect(response.statusCode).toBe(409);
        expect(await db('orders')).toHaveLength(0);
        expect(await db('order_items')).toHaveLength(0);
    });

    test('rejects games already owned by user', async () => {
        await db('library_entries').insert({
            user_id: user.id,
            game_id: games[0].id
        });

        const response = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id]
            });

        expect(response.statusCode).toBe(409);
        expect(await db('orders')).toHaveLength(0);
    });

    test('rolls back order when item insertion fails', async () => {
        await db.raw(`
            ALTER TABLE order_items
            ADD CONSTRAINT test_reject_items CHECK (false)
        `);

        try {
            const response = await request(app)
                .post('/api/orders')
                .send({
                    userId: user.id,
                    gameIds: [games[0].id]
                });

            expect(response.statusCode).toBe(400);
            expect(await db('orders')).toHaveLength(0);
            expect(await db('order_items')).toHaveLength(0);
        } finally {
            await db.raw(`
                ALTER TABLE order_items
                DROP CONSTRAINT test_reject_items
            `);
        }
    });
    test('pays an order and adds games to library', async () => {
    const created = await request(app)
        .post('/api/orders')
        .send({
            userId: user.id,
            gameIds: [games[0].id, games[1].id]
        });

    expect(created.statusCode).toBe(201);

    const response = await request(app)
        .post(`/api/orders/${created.body.id}/pay`);

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe('paid');
    expect(response.body.payment.amount).toBe('300.00');

    expect(await db('payments')).toHaveLength(1);
    expect(await db('library_entries')).toHaveLength(2);
    });

    test('prevents duplicate concurrent payments', async () => {
        const created = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id]
            });

        expect(created.statusCode).toBe(201);

        const url = `/api/orders/${created.body.id}/pay`;

        const responses = await Promise.all([
            request(app).post(url),
            request(app).post(url)
        ]);

        const statuses = responses
            .map(response => response.statusCode)
            .sort((a, b) => a - b);

        expect(statuses).toEqual([200, 409]);

        expect(await db('payments')).toHaveLength(1);
        expect(await db('library_entries')).toHaveLength(1);
    });

    test('prevents purchasing the same game in two orders', async () => {
        const data = {
            userId: user.id,
            gameIds: [games[0].id]
        };

        const first = await request(app)
            .post('/api/orders')
            .send(data);

        const second = await request(app)
            .post('/api/orders')
            .send(data);

        expect(first.statusCode).toBe(201);
        expect(second.statusCode).toBe(201);

        const results = await Promise.all([
            request(app).post(`/api/orders/${first.body.id}/pay`),
            request(app).post(`/api/orders/${second.body.id}/pay`)
        ]);

        const statuses = results
            .map(response => response.statusCode)
            .sort((a, b) => a - b);

        expect(statuses).toEqual([200, 409]);
        expect(await db('payments')).toHaveLength(1);
        expect(await db('library_entries')).toHaveLength(1);
    });

    test('rolls back payment when library insertion fails', async () => {
        const created = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id]
            });

        expect(created.statusCode).toBe(201);

        await db.raw(`
            ALTER TABLE library_entries
            ADD CONSTRAINT test_reject_library CHECK (false)
        `);

        try {
            const response = await request(app)
                .post(`/api/orders/${created.body.id}/pay`);

            expect(response.statusCode).toBe(400);
            expect(await db('payments')).toHaveLength(0);
            expect(await db('library_entries')).toHaveLength(0);

            const order = await db('orders')
                .where('id', created.body.id)
                .first();

            expect(order.status).toBe('pending');
        } finally {
            await db.raw(`
                ALTER TABLE library_entries
                DROP CONSTRAINT test_reject_library
            `);
        }
    });
    test('cancels a pending order', async () => {
        const created = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id]
            });

        expect(created.statusCode).toBe(201);

        const response = await request(app)
            .patch(`/api/orders/${created.body.id}/cancel`);

        expect(response.statusCode).toBe(200);
        expect(response.body.status).toBe('cancelled');

        const order = await db('orders')
            .where('id', created.body.id)
            .first();

        expect(order.status).toBe('cancelled');
        expect(await db('order_items')).toHaveLength(1);
        expect(await db('payments')).toHaveLength(0);
        expect(await db('library_entries')).toHaveLength(0);
    });

    test('rejects cancellation of a paid order', async () => {
        const created = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id]
            });

        expect(created.statusCode).toBe(201);

        const paid = await request(app)
            .post(`/api/orders/${created.body.id}/pay`);

        expect(paid.statusCode).toBe(200);

        const response = await request(app)
            .patch(`/api/orders/${created.body.id}/cancel`);

        expect(response.statusCode).toBe(409);

        const order = await db('orders')
            .where('id', created.body.id)
            .first();

        expect(order.status).toBe('paid');
        expect(await db('payments')).toHaveLength(1);
    });

    test('rejects repeated cancellation', async () => {
        const created = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id]
            });

        expect(created.statusCode).toBe(201);

        const url = `/api/orders/${created.body.id}/cancel`;

        const first = await request(app).patch(url);
        const second = await request(app).patch(url);

        expect(first.statusCode).toBe(200);
        expect(second.statusCode).toBe(409);
    });

    test('returns 404 for a nonexistent order', async () => {
        const response = await request(app)
            .patch('/api/orders/999999/cancel');

        expect(response.statusCode).toBe(404);
    });

    test('prevents concurrent payment and cancellation', async () => {
        const created = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id]
            });

        expect(created.statusCode).toBe(201);

        const orderId = created.body.id;

        const responses = await Promise.all([
            request(app).post(`/api/orders/${orderId}/pay`),
            request(app).patch(`/api/orders/${orderId}/cancel`)
        ]);

        const statuses = responses
            .map(response => response.statusCode)
            .sort((a, b) => a - b);

        expect(statuses).toEqual([200, 409]);

        const order = await db('orders')
            .where('id', orderId)
            .first();

        expect(['paid', 'cancelled']).toContain(order.status);

        const expectedCount = order.status === 'paid' ? 1 : 0;

        expect(await db('payments'))
            .toHaveLength(expectedCount);

        expect(await db('library_entries'))
            .toHaveLength(expectedCount);
    });
});