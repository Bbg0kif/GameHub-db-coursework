const {
    validateCreateOrder,
    validateOrderId
} = require('../../src/validators/orderValidator');

describe('Order validation', () => {
    test('accepts valid order data', () => {
        const data = {
            userId: 1,
            gameIds: [2, 3]
        };

        expect(validateCreateOrder(data)).toEqual(data);
    });

    test('rejects invalid user ID', () => {
        expect(() => validateCreateOrder({
            userId: -1,
            gameIds: [2]
        })).toThrow('userId must be a positive integer');
    });

    test('rejects empty game list', () => {
        expect(() => validateCreateOrder({
            userId: 1,
            gameIds: []
        })).toThrow('gameIds must be a non-empty array');
    });

    test('rejects duplicate games', () => {
        expect(() => validateCreateOrder({
            userId: 1,
            gameIds: [2, 2]
        })).toThrow('Duplicate games are not allowed');
    });

    test('rejects invalid game IDs', () => {
        expect(() => validateCreateOrder({
            userId: 1,
            gameIds: [-2]
        })).toThrow('All game IDs must be positive integers');
    });

    test('accepts valid order ID', () => {
        expect(validateOrderId('5')).toBe(5);
    });

    test('rejects invalid order ID', () => {
        expect(() => validateOrderId('abc'))
            .toThrow('Invalid order ID');
    });
});