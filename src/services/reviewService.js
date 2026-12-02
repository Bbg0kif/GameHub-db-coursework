const db = require('../config/database');
const AppError = require('../errors/AppError');
const repository = require('../repositories/reviewRepository');

const {
    ensureActiveUser
} = require('./userService');

async function deleteReview(userId, gameId) {
    return db.transaction(async (trx) => {

        await ensureActiveUser(trx, userId);

        const deletedCount =
            await repository.deleteReview(
                trx,
                userId,
                gameId
            );

        if (deletedCount === 0) {
            throw new AppError(
                'Review not found',
                404
            );
        }

        return {
            user_id: userId,
            game_id: gameId
        };
    });
}

module.exports = {
    deleteReview
};