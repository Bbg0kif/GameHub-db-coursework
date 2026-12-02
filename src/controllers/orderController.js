const orderService = require('../services/orderService');

const {
    validateCreateOrder,
    validateOrderId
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

async function payOrder(req, res) {
    const orderId = validateOrderId(req.params.id);

    const order = await orderService.payOrder(orderId);

    res.status(200).json(order);
}

async function cancelOrder(req, res) {
    const orderId = validateOrderId(req.params.id);

    const order = await orderService.cancelOrder(orderId);

    res.status(200).json(order);
}

module.exports = {
    createOrder,
    payOrder,
    cancelOrder
};