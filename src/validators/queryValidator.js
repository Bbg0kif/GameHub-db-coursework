const AppError = require('../errors/AppError');

const {
    validateEntityId
} = require('./entityValidator');

function readInteger(value, name, min, max, fallback) {
    if (value === undefined) {
        return fallback;
    }

    if (typeof value !== 'string' || !/^\d+$/.test(value)) {
        throw new AppError(`Invalid ${name}`, 400);
    }

    const number = Number(value);

    if (
        !Number.isInteger(number)
        || number < min
        || number > max
    ) {
        throw new AppError(`Invalid ${name}`, 400);
    }

    return number;
}

function readPrice(value, name) {
    if (value === undefined) {
        return undefined;
    }

    if (
        typeof value !== 'string'
        || !/^\d{1,8}(\.\d{1,2})?$/.test(value)
    ) {
        throw new AppError(`Invalid ${name}`, 400);
    }

    return value;
}

function validatePagination(query) {
    return {
        limit: readInteger(
            query.limit, 'limit', 1, 100, 20
        ),
        offset: readInteger(
            query.offset, 'offset', 0, 2147483647, 0
        )
    };
}

function validateGameQuery(query) {
    const { limit, offset } = validatePagination(query);

    const minPrice = readPrice(query.minPrice, 'minPrice');
    const maxPrice = readPrice(query.maxPrice, 'maxPrice');

    if (
        minPrice !== undefined
        && maxPrice !== undefined
        && Number(minPrice) > Number(maxPrice)
    ) {
        throw new AppError(
            'minPrice cannot exceed maxPrice',
            400
        );
    }

    let search;

    if (query.search !== undefined) {
        if (
            typeof query.search !== 'string'
            || query.search.length > 200
        ) {
            throw new AppError('Invalid search', 400);
        }

        search = query.search.trim();
    }

    const genreId = query.genreId === undefined
        ? undefined
        : validateEntityId(query.genreId, 'genre ID');

    const sort = query.sort === undefined
        ? 'title'
        : query.sort;

    if (!['title', 'price_asc', 'price_desc'].includes(sort)) {
        throw new AppError('Invalid sort option', 400);
    }

    return {
        search,
        genreId,
        minPrice,
        maxPrice,
        sort,
        limit,
        offset
    };
}

function validateHistoryQuery(query) {
    const pagination = validatePagination(query);
    const status = query.status;

    if (
        status !== undefined
        && !['pending', 'paid', 'cancelled'].includes(status)
    ) {
        throw new AppError('Invalid order status', 400);
    }

    return {
        ...pagination,
        status
    };
}

module.exports = {
    validatePagination,
    validateGameQuery,
    validateHistoryQuery
};