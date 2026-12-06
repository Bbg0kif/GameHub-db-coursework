const request = require('supertest');
const app = require('../../src/app');

describe('Swagger API documentation', () => {

    test('serves the Swagger UI page', async () => {
        const response = await request(app)
            .get('/api-docs/');

        expect(response.statusCode).toBe(200);

        expect(response.headers['content-type'])
            .toMatch(/html/);

        expect(response.text)
            .toContain('swagger-ui');
    });

    test('returns the OpenAPI specification', async () => {
        const response = await request(app)
            .get('/openapi.json');

        expect(response.statusCode).toBe(200);
        expect(response.body.openapi).toBe('3.0.3');
        expect(response.body.info.title).toBe('GameHub API');
        expect(response.body.info.version).toBe('1.0.0');

        expect(response.body.tags).toHaveLength(6);
    });

    test('documents all implemented API routes', async () => {
        const response = await request(app)
            .get('/openapi.json');

        expect(response.statusCode).toBe(200);

        const expectedRoutes = [
            ['/', 'get'],
            ['/health', 'get'],
            ['/health/db', 'get'],
            ['/api/games', 'get'],
            ['/api/orders', 'post'],
            ['/api/orders/{id}/pay', 'post'],
            ['/api/orders/{id}/cancel', 'patch'],
            ['/api/users/{id}', 'delete'],
            ['/api/users/{id}/library', 'get'],
            ['/api/users/{id}/orders', 'get'],
            ['/api/reviews/{userId}/{gameId}', 'delete'],
            ['/api/analytics/developers', 'get'],
            ['/api/analytics/top-games', 'get'],
            ['/api/analytics/monthly-sales', 'get'],
            ['/api/analytics/customers', 'get']
        ];

        const paths = response.body.paths;

        expect(Object.keys(paths)).toHaveLength(15);

        for (const [path, method] of expectedRoutes) {
            expect(paths[path]).toBeDefined();
            expect(paths[path][method]).toBeDefined();
            expect(paths[path][method].responses)
                .toBeDefined();
        }

        expect(paths['/api/orders'].post.requestBody)
            .toBeDefined();
    });
});