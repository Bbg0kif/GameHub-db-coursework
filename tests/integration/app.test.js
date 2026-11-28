const request = require('supertest');
const app = require('../../src/app');

describe('GameHub API', () => {

    test('GET / returns API information', async () => {
        const response = await request(app).get('/');

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe('GameHub API');
        expect(response.body.version).toBe('1.0.0');
    });

    test('GET /health returns service status', async () => {
        const response = await request(app).get('/health');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({
            status: 'ok',
            service: 'GameHub API'
        });
    });

});