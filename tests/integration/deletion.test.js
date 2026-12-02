const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/database');

const describeDatabase = process.env.RUN_DB_TESTS === '1'
    ? describe
    : describe.skip;

describeDatabase('Deletion operations', () => {
    let user;
    let games;
    let paidOrderId;
    let pendingOrderId;

    beforeEach(async () => {
        const result = await db.raw(
            'SELECT current_database() AS name'
        );

        if (result.rows[0].name !== 'gamehub_test') {
            throw new Error(
                'Database tests require gamehub_test'
            );
        }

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
                username: 'deletion_test',
                email: 'deletion@example.com'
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
                }
            ])
            .returning('*');

        const created = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[0].id]
            });

        expect(created.statusCode).toBe(201);

        paidOrderId = created.body.id;

        const paid = await request(app)
            .post(`/api/orders/${paidOrderId}/pay`);

        expect(paid.statusCode).toBe(200);

        const pending = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[1].id]
            });

        expect(pending.statusCode).toBe(201);

        pendingOrderId = pending.body.id;

        await db('reviews').insert({
            user_id: user.id,
            game_id: games[0].id,
            rating: 5,
            comment: 'Test review'
        });
    });

    afterAll(async () => {
        await db.destroy();
    });

    test('soft deletes a user and preserves history', async () => {
        const response = await request(app)
            .delete(`/api/users/${user.id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.user.deleted_at).not.toBeNull();

        const storedUser = await db('users')
            .where('id', user.id)
            .first();

        expect(storedUser.deleted_at).not.toBeNull();

        expect(await db('users')).toHaveLength(1);
        expect(await db('orders')).toHaveLength(2);
        expect(await db('order_items')).toHaveLength(2);
        expect(await db('payments')).toHaveLength(1);
        expect(await db('library_entries')).toHaveLength(1);
        expect(await db('reviews')).toHaveLength(1);
    });

    test('rejects repeated user deactivation', async () => {
        const url = `/api/users/${user.id}`;

        const first = await request(app).delete(url);
        const second = await request(app).delete(url);

        expect(first.statusCode).toBe(200);
        expect(second.statusCode).toBe(409);
    });

    test('prevents orders from deactivated users', async () => {
        const deleted = await request(app)
            .delete(`/api/users/${user.id}`);

        expect(deleted.statusCode).toBe(200);

        const created = await request(app)
            .post('/api/orders')
            .send({
                userId: user.id,
                gameIds: [games[1].id]
            });

        expect(created.statusCode).toBe(409);

        const paid = await request(app)
            .post(`/api/orders/${pendingOrderId}/pay`);

        expect(paid.statusCode).toBe(409);

        expect(await db('orders')).toHaveLength(2);
        expect(await db('payments')).toHaveLength(1);
    });

    test('rejects invalid and nonexistent user IDs', async () => {
        const invalid = await request(app)
            .delete('/api/users/abc');

        const missing = await request(app)
            .delete('/api/users/999999');

        expect(invalid.statusCode).toBe(400);
        expect(missing.statusCode).toBe(404);
    });
    test('hard deletes a review and preserves ownership', async () => {
        const response = await request(app)
            .delete(`/api/reviews/${user.id}/${games[0].id}`);

        expect(response.statusCode).toBe(200);

        expect(await db('reviews')).toHaveLength(0);
        expect(await db('users')).toHaveLength(1);
        expect(await db('library_entries')).toHaveLength(1);
        expect(await db('payments')).toHaveLength(1);
        expect(await db('orders')).toHaveLength(2);
        expect(await db('games')).toHaveLength(2);
    });

    test('rejects deletion of a nonexistent review', async () => {
        const response = await request(app)
            .delete(`/api/reviews/${user.id}/${games[1].id}`);

        expect(response.statusCode).toBe(404);
        expect(await db('reviews')).toHaveLength(1);
    });

    test('prevents review deletion by a deactivated user', async () => {
        const deleted = await request(app)
            .delete(`/api/users/${user.id}`);

        expect(deleted.statusCode).toBe(200);

        const response = await request(app)
            .delete(`/api/reviews/${user.id}/${games[0].id}`);

        expect(response.statusCode).toBe(409);
        expect(await db('reviews')).toHaveLength(1);
    });

    test('rejects invalid review identifiers', async () => {
        const response = await request(app)
            .delete('/api/reviews/abc/1');

        expect(response.statusCode).toBe(400);
        expect(await db('reviews')).toHaveLength(1);
    });
});