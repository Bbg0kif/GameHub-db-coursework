const db = require('../../src/config/database');

const describeDatabase = process.env.RUN_DB_TESTS === '1'
    ? describe
    : describe.skip;

describeDatabase('Database integrity constraints', () => {
    let trx;
    let user;
    let developer;
    let games;
    let paidOrder;
    let pendingOrder;

    beforeEach(async () => {
        const result = await db.raw(
            'SELECT current_database() AS name'
        );

        if (result.rows[0].name !== 'gamehub_test') {
            throw new Error(
                'Database tests require gamehub_test'
            );
        }

        trx = await db.transaction();

        [user] = await trx('users')
            .insert({
                username: 'constraint_user',
                email: 'constraint@example.com'
            })
            .returning('*');

        [developer] = await trx('developers')
            .insert({
                name: 'Constraint Test Studio'
            })
            .returning('*');

        games = await trx('games')
            .insert([
                {
                    developer_id: developer.id,
                    title: 'Constraint Game One',
                    price: '100.00'
                },
                {
                    developer_id: developer.id,
                    title: 'Constraint Game Two',
                    price: '200.00'
                }
            ])
            .returning('*');

        [paidOrder] = await trx('orders')
            .insert({
                user_id: user.id,
                status: 'paid'
            })
            .returning('*');

        [pendingOrder] = await trx('orders')
            .insert({
                user_id: user.id,
                status: 'pending'
            })
            .returning('*');

        await trx('order_items').insert([
            {
                order_id: paidOrder.id,
                game_id: games[0].id,
                unit_price: '100.00'
            },
            {
                order_id: pendingOrder.id,
                game_id: games[1].id,
                unit_price: '200.00'
            }
        ]);

        await trx('payments').insert({
            order_id: paidOrder.id,
            amount: '100.00'
        });

        await trx('library_entries').insert({
            user_id: user.id,
            game_id: games[0].id
        });
    });

    afterEach(async () => {
        if (trx) {
            await trx.rollback();
            trx = undefined;
        }
    });

    afterAll(async () => {
        await db.destroy();
    });

    // 1. UNIQUE constraint

    test('rejects duplicate email addresses', async () => {
        await expect(
            trx('users').insert({
                username: 'another_user',
                email: user.email
            })
        ).rejects.toMatchObject({
            code: '23505'
        });
    });

    // 2. CHECK constraint for username

    test('rejects empty usernames', async () => {
        await expect(
            trx('users').insert({
                username: '   ',
                email: 'empty@example.com'
            })
        ).rejects.toMatchObject({
            code: '23514'
        });
    });

    // 3. CHECK constraint for email

    test('rejects invalid email addresses', async () => {
        await expect(
            trx('users').insert({
                username: 'invalid_email',
                email: 'invalid-email'
            })
        ).rejects.toMatchObject({
            code: '23514'
        });
    });

    // 4. NOT NULL constraint

    test('rejects null usernames', async () => {
        await expect(
            trx('users').insert({
                username: null,
                email: 'null@example.com'
            })
        ).rejects.toMatchObject({
            code: '23502'
        });
    });

    // 5. FOREIGN KEY constraint

    test('rejects games with nonexistent developers', async () => {
        await expect(
            trx('games').insert({
                developer_id: -1,
                title: 'Invalid Developer Game',
                price: '100.00'
            })
        ).rejects.toMatchObject({
            code: '23503'
        });
    });

    // 6. CHECK constraint for price

    test('rejects negative game prices', async () => {
        await expect(
            trx('games').insert({
                developer_id: developer.id,
                title: 'Invalid Price Game',
                price: '-100.00'
            })
        ).rejects.toMatchObject({
            code: '23514'
        });
    });

    // 7. CHECK constraint for order status

    test('rejects invalid order statuses', async () => {
        await expect(
            trx('orders').insert({
                user_id: user.id,
                status: 'unknown'
            })
        ).rejects.toMatchObject({
            code: '23514'
        });
    });

    // 8. Composite primary key

    test('rejects duplicate library entries', async () => {
        await expect(
            trx('library_entries').insert({
                user_id: user.id,
                game_id: games[0].id
            })
        ).rejects.toMatchObject({
            code: '23505'
        });
    });

    // 9. Composite foreign key

    test('rejects reviews for games not owned by user', async () => {
        await expect(
            trx('reviews').insert({
                user_id: user.id,
                game_id: games[1].id,
                rating: 5
            })
        ).rejects.toMatchObject({
            code: '23503'
        });
    });

    // 10. CHECK constraint for rating

    test('rejects invalid review ratings', async () => {
        await expect(
            trx('reviews').insert({
                user_id: user.id,
                game_id: games[0].id,
                rating: 6
            })
        ).rejects.toMatchObject({
            code: '23514'
        });
    });

    // 11. ON DELETE CASCADE for order items

    test('cascades deletion of unpaid order items', async () => {
        await trx('orders')
            .where('id', pendingOrder.id)
            .del();

        const items = await trx('order_items')
            .where('order_id', pendingOrder.id);

        expect(items).toHaveLength(0);

        const game = await trx('games')
            .where('id', games[1].id)
            .first();

        expect(game).toBeDefined();
    });

    // 12. ON DELETE RESTRICT for paid orders

    test('prevents deletion of orders with payments', async () => {
        await expect(
            trx('orders')
                .where('id', paidOrder.id)
                .del()
        ).rejects.toMatchObject({
            code: '23503'
        });
    });

    // 13. ON DELETE CASCADE for game genres

    test('removes genre relations without deleting games', async () => {
        const [genre] = await trx('genres')
            .insert({
                name: 'Constraint Test Genre'
            })
            .returning('*');

        await trx('game_genres').insert({
            game_id: games[0].id,
            genre_id: genre.id
        });

        await trx('genres')
            .where('id', genre.id)
            .del();

        const relations = await trx('game_genres')
            .where('genre_id', genre.id);

        expect(relations).toHaveLength(0);

        const game = await trx('games')
            .where('id', games[0].id)
            .first();

        expect(game).toBeDefined();
    });
});