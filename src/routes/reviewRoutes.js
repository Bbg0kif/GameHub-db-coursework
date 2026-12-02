const express = require('express');
const controller = require('../controllers/reviewController');

const router = express.Router();

router.delete(
    '/:userId/:gameId',
    controller.deleteReview
);

module.exports = router;