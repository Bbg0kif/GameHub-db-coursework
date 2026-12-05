const repository = require('../repositories/analyticsRepository');

async function getDeveloperRevenue(minRevenue) {
    const items = await repository.getDeveloperRevenue(
        minRevenue
    );

    return { items };
}

async function getTopGamesByGenre(top) {
    const items = await repository.getTopGamesByGenre(
        top
    );

    return { items };
}

async function getMonthlySales() {
    const items = await repository.getMonthlySales();

    return { items };
}

async function getCustomerActivity(minOrders) {
    const items = await repository.getCustomerActivity(
        minOrders
    );

    return { items };
}

module.exports = {
    getDeveloperRevenue,
    getTopGamesByGenre,
    getMonthlySales,
    getCustomerActivity
};