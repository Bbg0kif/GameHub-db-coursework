const express = require('express');
const controller = require('../controllers/userController');

const router = express.Router();

router.delete('/:id', controller.deactivateUser);

module.exports = router;