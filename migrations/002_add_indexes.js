exports.up = async function (knex) {
    await knex.raw(`
        CREATE INDEX idx_games_price
            ON games(price);

        CREATE INDEX idx_game_genres_genre_id
            ON game_genres(genre_id, game_id);

        CREATE INDEX idx_orders_user_created
            ON orders(user_id, created_at);

        CREATE INDEX idx_order_items_game_id
            ON order_items(game_id);

        CREATE INDEX idx_library_entries_game_id
            ON library_entries(game_id);
    `);
};

exports.down = async function (knex) {
    await knex.raw(`
        DROP INDEX idx_library_entries_game_id;
        DROP INDEX idx_order_items_game_id;
        DROP INDEX idx_orders_user_created;
        DROP INDEX idx_game_genres_genre_id;
        DROP INDEX idx_games_price;
    `);
};