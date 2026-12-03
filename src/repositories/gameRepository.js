const db = require('../config/database');

async function findGames(filters) {
    const query = db('games as g')
        .join(
            'developers as d',
            'g.developer_id',
            'd.id'
        )
        .select(
            'g.id',
            'g.title',
            'g.description',
            'g.price',
            'g.release_date',
            'd.name as developer'
        )
        .where('g.is_active', true);

    if (filters.search) {
        const escapedSearch = filters.search.replace(
            /[\\%_]/g,
            '\\$&'
        );

        query.whereILike(
            'g.title',
            `%${escapedSearch}%`
        );
    }

    if (filters.genreId !== undefined) {
        query.whereExists(
            db('game_genres as gg')
                .select('gg.game_id')
                .whereColumn('gg.game_id', 'g.id')
                .where('gg.genre_id', filters.genreId)
        );
    }

    if (filters.minPrice !== undefined) {
        query.where(
            'g.price',
            '>=',
            filters.minPrice
        );
    }

    if (filters.maxPrice !== undefined) {
        query.where(
            'g.price',
            '<=',
            filters.maxPrice
        );
    }

    switch (filters.sort) {
        case 'price_asc':
            query.orderBy('g.price', 'asc');
            break;

        case 'price_desc':
            query.orderBy('g.price', 'desc');
            break;

        default:
            query.orderBy('g.title', 'asc');
    }

    return query
        .orderBy('g.id', 'asc')
        .limit(filters.limit)
        .offset(filters.offset);
}

module.exports = {
    findGames
};