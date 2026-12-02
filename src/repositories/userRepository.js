async function findUserForUpdate(trx, userId) {
    return trx('users')
        .where('id', userId)
        .forUpdate()
        .first();
}

async function deactivateUser(trx, userId) {
    const [user] = await trx('users')
        .where('id', userId)
        .whereNull('deleted_at')
        .update({
            deleted_at: trx.fn.now()
        })
        .returning([
            'id',
            'username',
            'deleted_at'
        ]);

    return user;
}

module.exports = {
    findUserForUpdate,
    deactivateUser
};