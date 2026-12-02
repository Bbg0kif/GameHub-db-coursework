async function deleteReview(trx, userId, gameId) {
    return trx('reviews')
        .where('user_id', userId)
        .where('game_id', gameId)
        .del();
}

module.exports = {
    deleteReview
};