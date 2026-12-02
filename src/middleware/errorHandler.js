const AppError = require('../errors/AppError');

function errorHandler(error, req, res, next) {
    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            error: error.message
        });
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            error: 'Invalid JSON body'
        });
    }

    if (error.code === '23505') {
        return res.status(409).json({
            error: 'Unique constraint violation'
        });
    }

    if (error.code === '23503') {
        return res.status(409).json({
            error: 'Foreign key constraint violation'
        });
    }

    if (error.code === '23514') {
        return res.status(400).json({
            error: 'Check constraint violation'
        });
    }

    console.error('Unexpected error:', error.code || error.name);

    return res.status(500).json({
        error: 'Internal server error'
    });
}

module.exports = errorHandler;