const request = require('supertest');
const app = require('../../src/app');
const db = require('../../src/config/database');
const { seed } = require('../../seeds/001_demo_data');

const describeDatabase = process.env.RUN_DB_TESTS === '1'
    ? describe
    : describe.skip;

describeDatabase('Analytics operations', () => {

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

    test('calculates correct developer revenue', async () => {
        const response = await request(app)
            .get('/api/analytics/developers');

        expect(response.statusCode).toBe(200);

        const items = response.body.items.map(item => [
            item.developer,
            item.games_sold,
            item.copies_sold,
            item.revenue
        ]);

        expect(items).toEqual([
            ['Northlight Studio', '2', '5', '3495.00'],
            ['Blue Horizon', '1', '2', '1198.00'],
            ['Moonrise Games', '1', '1', '299.00'],
            ['Pixel Forge', '2', '2', '199.00']
        ]);
    });

    test('filters developers by minimum revenue', async () => {
        const response = await request(app)
            .get('/api/analytics/developers?minRevenue=1000');

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(2);

        expect(response.body.items.map(item => item.developer))
            .toEqual([
                'Northlight Studio',
                'Blue Horizon'
            ]);
    });

    test('ranks games correctly within each genre', async () => {
        const response = await request(app)
            .get('/api/analytics/top-games');

        expect(response.statusCode).toBe(200);

        const rpg = response.body.items.filter(
            item => item.genre === 'RPG'
        );

        expect(rpg.map(item => [
            item.title,
            item.copies_sold,
            item.sales_rank
        ])).toEqual([
            ['Neon District', '3', '1'],
            ['Shadow Kingdom', '2', '2']
        ]);
    });

    test('preserves equal ranks for tied games', async () => {
        const response = await request(app)
            .get('/api/analytics/top-games?top=1');

        expect(response.statusCode).toBe(200);

        const indie = response.body.items.filter(
            item => item.genre === 'Indie'
        );

        expect(indie.map(item => item.title))
            .toEqual([
                'Cozy Valley',
                'Lost Islands',
                'Starlight Runner'
            ]);

        expect(response.body.items.every(
            item => item.sales_rank === '1'
        )).toBe(true);
    });

    test('excludes unpaid games and includes free purchases', async () => {
        const response = await request(app)
            .get('/api/analytics/top-games');

        expect(response.statusCode).toBe(200);

        const titles = response.body.items.map(
            item => item.title
        );

        expect(titles).not.toContain('Beyond Earth');
        expect(titles).not.toContain('Midnight Arena');

        const cozyValley = response.body.items.find(
            item => item.title === 'Cozy Valley'
        );

        expect(cozyValley.copies_sold).toBe('1');
        expect(cozyValley.revenue).toBe('0.00');
    });

    test('calculates monthly revenue and growth', async () => {
        const response = await request(app)
            .get('/api/analytics/monthly-sales');

        expect(response.statusCode).toBe(200);

        expect(response.body.items).toEqual([
            {
                month: '2026-10',
                order_count: '3',
                revenue: '3494.00',
                previous_revenue: null,
                growth_percent: null
            },
            {
                month: '2026-11',
                order_count: '3',
                revenue: '1697.00',
                previous_revenue: '3494.00',
                growth_percent: '-51.43'
            }
        ]);
    });

    test('calculates customer spending and preserves historical data', async () => {
        const response = await request(app)
            .get('/api/analytics/customers');

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(5);

        const alex = response.body.items.find(
            item => item.username === 'alex'
        );

        expect(alex.order_count).toBe('2');
        expect(alex.total_spent).toBe('1497.00');
        expect(alex.average_order_value).toBe('748.50');
        expect(alex.customer_tier).toBe('returning');

        const daniel = response.body.items.find(
            item => item.username === 'daniel'
        );

        expect(daniel.is_active).toBe(false);
        expect(daniel.total_spent).toBe('899.00');
    });

    test('filters customers by paid order count', async () => {
        const response = await request(app)
            .get('/api/analytics/customers?minOrders=2');

        expect(response.statusCode).toBe(200);
        expect(response.body.items).toHaveLength(1);
        expect(response.body.items[0].username).toBe('alex');
    });

    test('includes customers without purchases', async () => {
        const [user] = await db('users')
            .insert({
                username: 'new_customer',
                email: 'new_customer@example.com'
            })
            .returning('id');

        try {
            const response = await request(app)
                .get('/api/analytics/customers');

            expect(response.statusCode).toBe(200);

            const customer = response.body.items.find(
                item => item.username === 'new_customer'
            );

            expect(customer.order_count).toBe('0');
            expect(customer.total_spent).toBe('0.00');
            expect(customer.average_order_value).toBe('0.00');
            expect(customer.customer_tier).toBe('no_purchases');
        } finally {
            await db('users')
                .where('id', user.id)
                .del();
        }
    });

    test('rejects invalid analytics parameters', async () => {
        const invalidUrls = [
            '/api/analytics/developers?minRevenue=-1',
            '/api/analytics/developers?minRevenue=abc',
            '/api/analytics/top-games?top=0',
            '/api/analytics/top-games?top=21',
            '/api/analytics/top-games?top=1.5',
            '/api/analytics/customers?minOrders=-1',
            '/api/analytics/customers?minOrders=abc'
        ];

        for (const url of invalidUrls) {
            const response = await request(app).get(url);

            expect(response.statusCode).toBe(400);
        }
    });
});