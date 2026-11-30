exports.up = async function (knex) {
    await knex.raw(`
        CREATE TABLE users (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            username VARCHAR(50) NOT NULL UNIQUE,
            email VARCHAR(255) NOT NULL UNIQUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            deleted_at TIMESTAMPTZ,

            CONSTRAINT chk_users_username
                CHECK (TRIM(username) <> ''),

            CONSTRAINT chk_users_email
                CHECK (POSITION('@' IN email) > 0)
        );

        CREATE TABLE developers (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            name VARCHAR(150) NOT NULL UNIQUE,
            country VARCHAR(100),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

            CONSTRAINT chk_developers_name
                CHECK (TRIM(name) <> '')
        );

        CREATE TABLE games (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            developer_id INTEGER NOT NULL,
            title VARCHAR(200) NOT NULL,
            description TEXT,
            price NUMERIC(10, 2) NOT NULL,
            release_date DATE,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

            CONSTRAINT fk_games_developer
                FOREIGN KEY (developer_id)
                REFERENCES developers(id)
                ON DELETE RESTRICT,

            CONSTRAINT uq_games_developer_title
                UNIQUE (developer_id, title),

            CONSTRAINT chk_games_title
                CHECK (TRIM(title) <> ''),

            CONSTRAINT chk_games_price
                CHECK (price >= 0 AND price <> 'NaN'::numeric)
        );

        CREATE TABLE genres (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            name VARCHAR(100) NOT NULL UNIQUE,

            CONSTRAINT chk_genres_name
                CHECK (TRIM(name) <> '')
        );

        CREATE TABLE game_genres (
            game_id INTEGER NOT NULL,
            genre_id INTEGER NOT NULL,

            PRIMARY KEY (game_id, genre_id),

            CONSTRAINT fk_game_genres_game
                FOREIGN KEY (game_id)
                REFERENCES games(id)
                ON DELETE CASCADE,

            CONSTRAINT fk_game_genres_genre
                FOREIGN KEY (genre_id)
                REFERENCES genres(id)
                ON DELETE CASCADE
        );

        CREATE TABLE orders (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            user_id INTEGER NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'pending',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

            CONSTRAINT fk_orders_user
                FOREIGN KEY (user_id)
                REFERENCES users(id)
                ON DELETE RESTRICT,

            CONSTRAINT chk_orders_status
                CHECK (
                    status IN ('pending', 'paid', 'cancelled')
                )
        );

        CREATE TABLE order_items (
            order_id INTEGER NOT NULL,
            game_id INTEGER NOT NULL,
            unit_price NUMERIC(10, 2) NOT NULL,

            PRIMARY KEY (order_id, game_id),

            CONSTRAINT fk_order_items_order
                FOREIGN KEY (order_id)
                REFERENCES orders(id)
                ON DELETE CASCADE,

            CONSTRAINT fk_order_items_game
                FOREIGN KEY (game_id)
                REFERENCES games(id)
                ON DELETE RESTRICT,

            CONSTRAINT chk_order_items_price
                CHECK (
                    unit_price >= 0
                    AND unit_price <> 'NaN'::numeric
                )
        );

        CREATE TABLE payments (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            order_id INTEGER NOT NULL UNIQUE,
            amount NUMERIC(12, 2) NOT NULL,
            paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

            CONSTRAINT fk_payments_order
                FOREIGN KEY (order_id)
                REFERENCES orders(id)
                ON DELETE RESTRICT,

            CONSTRAINT chk_payments_amount
                CHECK (amount >= 0 AND amount <> 'NaN'::numeric)
        );

        CREATE TABLE library_entries (
            user_id INTEGER NOT NULL,
            game_id INTEGER NOT NULL,
            acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

            PRIMARY KEY (user_id, game_id),

            CONSTRAINT fk_library_entries_user
                FOREIGN KEY (user_id)
                REFERENCES users(id)
                ON DELETE RESTRICT,

            CONSTRAINT fk_library_entries_game
                FOREIGN KEY (game_id)
                REFERENCES games(id)
                ON DELETE RESTRICT
        );

        CREATE TABLE reviews (
            user_id INTEGER NOT NULL,
            game_id INTEGER NOT NULL,
            rating INTEGER NOT NULL,
            comment TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

            PRIMARY KEY (user_id, game_id),

            CONSTRAINT fk_reviews_library_entry
                FOREIGN KEY (user_id, game_id)
                REFERENCES library_entries(user_id, game_id)
                ON DELETE RESTRICT,

            CONSTRAINT chk_reviews_rating
                CHECK (rating BETWEEN 1 AND 5)
        );
    `);
};

exports.down = async function (knex) {
    await knex.raw(`
        DROP TABLE reviews;
        DROP TABLE library_entries;
        DROP TABLE payments;
        DROP TABLE order_items;
        DROP TABLE orders;
        DROP TABLE game_genres;
        DROP TABLE genres;
        DROP TABLE games;
        DROP TABLE developers;
        DROP TABLE users;
    `);
};