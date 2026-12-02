const reviewService = require('../services/reviewService');

const {
    validateEntityId
} = require('../validators/entityValidator');

async function deleteReview(req, res) {
    const userId = validateEntityId(
        req.params.userId,
        'user ID'
    );

    const gameId = validateEntityId(
        req.params.gameId,
        'game ID'
    );

    const review = await reviewService.deleteReview(
        userId,
        gameId
    );

    res.status(200).json({
        message: 'Review deleted successfully',
        review
    });
}

module.exports = {
    deleteReview
};