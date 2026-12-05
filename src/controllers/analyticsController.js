const service = require('../services/analyticsService');

const {
    validateMinRevenue,
    validateTop,
    validateMinOrders
} = require('../validators/analyticsValidator');

async function getDeveloperRevenue(req, res) {
    const minRevenue = validateMinRevenue(
        req.query.minRevenue
    );

    const result = await service.getDeveloperRevenue(
        minRevenue
    );

    res.status(200).json(result);
}

async function getTopGamesByGenre(req, res) {
    const top = validateTop(req.query.top);

    const result = await service.getTopGamesByGenre(
        top
    );

    res.status(200).json(result);
}

async function getMonthlySales(req, res) {
    const result = await service.getMonthlySales();

    res.status(200).json(result);
}

async function getCustomerActivity(req, res) {
    const minOrders = validateMinOrders(
        req.query.minOrders
    );

    const result = await service.getCustomerActivity(
        minOrders
    );

    res.status(200).json(result);
}

module.exports = {
    getDeveloperRevenue,
    getTopGamesByGenre,
    getMonthlySales,
    getCustomerActivity
};