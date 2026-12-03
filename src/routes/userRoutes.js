const express = require('express');
const controller = require('../controllers/userController');

const router = express.Router();

router.get('/:id/library', controller.getLibrary);
router.get('/:id/orders', controller.getOrderHistory);
router.delete('/:id', controller.deactivateUser);

module.exports = router;