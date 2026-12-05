const express = require('express');

const controller = require(
    '../controllers/analyticsController'
);

const router = express.Router();

router.get('/developers', controller.getDeveloperRevenue);

router.get('/top-games', controller.getTopGamesByGenre);

router.get('/monthly-sales', controller.getMonthlySales);

router.get('/customers', controller.getCustomerActivity);

module.exports = router;