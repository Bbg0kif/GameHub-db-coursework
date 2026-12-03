const gameService = require('../services/gameService');

const {
    validateGameQuery
} = require('../validators/queryValidator');

async function getGames(req, res) {
    const filters = validateGameQuery(req.query);

    const games = await gameService.getGames(filters);

    res.status(200).json(games);
}

module.exports = {
    getGames
};