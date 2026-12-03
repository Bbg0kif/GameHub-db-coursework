const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/database');
const { seed } = require('../../seeds/001_demo_data');

const describeDatabase = process.env.RUN_DB_TESTS === '1'
    ? describe
    : describe.skip;

describeDatabase('Read operations', () => {

    beforeAll(async () => {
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

        await seed(db);
    });

    afterAll(async () => {
        await db.destroy();
    });

    test('returns only active games', async () => {
        const response = await request(app)
            .get('/api/games');

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(7);

        const titles = response.body.items.map(
            game => game.title
        );

        expect(titles).not.toContain('Midnight Arena');
    });

    test('filters games by genre and price', async () => {
        const genre = await db('genres')
            .where('name', 'RPG')
            .first();

        const response = await request(app)
            .get('/api/games')
            .query({
                genreId: genre.id,
                minPrice: 400,
                maxPrice: 1000
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(1);
        expect(response.body.items[0].title)
            .toBe('Neon District');
    });

    test('searches games ignoring letter case', async () => {
        const response = await request(app)
            .get('/api/games?search=SHADOW');

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(1);
        expect(response.body.items[0].title)
            .toBe('Shadow Kingdom');
    });

    test('sorts and paginates games', async () => {
        const response = await request(app)
            .get('/api/games?sort=price_asc&limit=2&offset=2');

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(2);

        expect(response.body.items.map(game => game.title))
            .toEqual([
                'Starlight Runner',
                'Shadow Kingdom'
            ]);

        expect(response.body.limit).toBe(2);
        expect(response.body.offset).toBe(2);
    });

    test('returns free games', async () => {
        const response = await request(app)
            .get('/api/games?maxPrice=0');

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(1);
        expect(response.body.items[0].price).toBe('0.00');
        expect(response.body.items[0].title)
            .toBe('Cozy Valley');
    });

    test('rejects invalid query parameters', async () => {
        const invalidQueries = [
            'minPrice=-1',
            'limit=0',
            'limit=101',
            'offset=-1',
            'genreId=abc',
            'sort=invalid',
            'minPrice=500&maxPrice=100'
        ];

        for (const query of invalidQueries) {
            const response = await request(app)
                .get(`/api/games?${query}`);

            expect(response.statusCode).toBe(400);
        }
    });
    test('returns the user game library', async () => {
        const user = await db('users')
            .where('username', 'alex')
            .first();

        const response = await request(app)
            .get(`/api/users/${user.id}/library`);

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(3);

        expect(response.body.items.map(game => game.title))
            .toEqual([
                'Lost Islands',
                'Neon District',
                'Shadow Kingdom'
            ]);
    });

    test('returns order history with correct totals', async () => {
        const user = await db('users')
            .where('username', 'alex')
            .first();

        const response = await request(app)
            .get(`/api/users/${user.id}/orders`);

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(2);

        expect(response.body.items.map(order => order.total_amount))
            .toEqual(['199.00', '1298.00']);

        expect(response.body.items.map(order => order.status))
            .toEqual(['paid', 'paid']);
    });

    test('filters unpaid orders and preserves null payments', async () => {
        const user = await db('users')
            .where('username', 'victoria')
            .first();

        const response = await request(app)
            .get(`/api/users/${user.id}/orders?status=pending`);

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(1);

        const order = response.body.items[0];

        expect(order.status).toBe('pending');
        expect(order.total_amount).toBe('698.00');
        expect(order.payment_amount).toBeNull();
        expect(order.paid_at).toBeNull();
    });

    test('filters out deactivated users', async () => {
        const user = await db('users')
            .where('username', 'daniel')
            .first();

        const library = await request(app)
            .get(`/api/users/${user.id}/library`);

        const orders = await request(app)
            .get(`/api/users/${user.id}/orders`);

        expect(library.statusCode).toBe(404);
        expect(orders.statusCode).toBe(404);
    });

    test('rejects invalid and nonexistent users', async () => {
        const invalid = await request(app)
            .get('/api/users/abc/library');

        const missing = await request(app)
            .get('/api/users/999999/orders');

        const invalidStatus = await request(app)
            .get('/api/users/1/orders?status=invalid');

        expect(invalid.statusCode).toBe(400);
        expect(missing.statusCode).toBe(404);
        expect(invalidStatus.statusCode).toBe(400);
    });

    test('paginates library and order history', async () => {
        const user = await db('users')
            .where('username', 'alex')
            .first();

        const library = await request(app)
            .get(`/api/users/${user.id}/library?limit=1&offset=1`);

        const orders = await request(app)
            .get(`/api/users/${user.id}/orders?limit=1&offset=1`);

        expect(library.statusCode).toBe(200);
        expect(library.body.items).toHaveLength(1);
        expect(library.body.items[0].title)
            .toBe('Neon District');

        expect(orders.statusCode).toBe(200);
        expect(orders.body.items).toHaveLength(1);
        expect(orders.body.items[0].total_amount)
            .toBe('1298.00');
    });
});