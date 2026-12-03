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
});