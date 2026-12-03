const repository = require('../repositories/gameRepository');

async function getGames(filters) {
    const games = await repository.findGames(filters);

    return {
        items: games,
        limit: filters.limit,
        offset: filters.offset
    };
}

module.exports = {
    getGames
};