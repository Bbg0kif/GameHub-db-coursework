const express = require('express');
const controller = require('../controllers/gameController');

const router = express.Router();

router.get('/', controller.getGames);

module.exports = router;