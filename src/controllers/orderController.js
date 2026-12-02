const orderService = require('../services/orderService');

const {
    validateCreateOrder
} = require('../validators/orderValidator');

async function createOrder(req, res) {
    const { userId, gameIds } = validateCreateOrder(
        req.body
    );

    const order = await orderService.createOrder(
        userId,
        gameIds
    );

    res.status(201).json(order);
}

module.exports = {
    createOrder
};