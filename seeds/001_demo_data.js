exports.seed = async function (knex) {
    await knex.transaction(async (trx) => {

        // 1. Protect existing database records

        const tables = [
            'users',
            'developers',
            'games',
            'genres',
            'game_genres',
            'orders',
            'order_items',
            'payments',
            'library_entries',
            'reviews'
        ];

        for (const table of tables) {
            const existingRecord = await trx(table).first();

            if (existingRecord) {
                throw new Error(
                    'Demo seed requires an empty database.'
                );
            }
        }

        const initialDate = '2026-10-01T10:00:00Z';

        // 2. Create users

        const users = await trx('users')
            .insert([
                {
                    username: 'alex',
                    email: 'alex@example.com',
                    created_at: initialDate
                },
                {
                    username: 'victoria',
                    email: 'victoria@example.com',
                    created_at: initialDate
                },
                {
                    username: 'max',
                    email: 'max@example.com',
                    created_at: initialDate
                },
                {
                    username: 'anna',
                    email: 'anna@example.com',
                    created_at: initialDate
                },
                {
                    username: 'daniel',
                    email: 'daniel@example.com',
                    created_at: initialDate,
                    deleted_at: '2026-11-25T12:00:00Z'
                }
            ])
            .returning(['id', 'username']);

        const userIds = Object.fromEntries(
            users.map(user => [user.username, user.id])
        );

        // 3. Create developers

        const developers = await trx('developers')
            .insert([
                {
                    name: 'Northlight Studio',
                    country: 'Poland',
                    created_at: initialDate
                },
                {
                    name: 'Pixel Forge',
                    country: 'Ukraine',
                    created_at: initialDate
                },
                {
                    name: 'Moonrise Games',
                    country: 'Canada',
                    created_at: initialDate
                },
                {
                    name: 'Blue Horizon',
                    country: 'Germany',
                    created_at: initialDate
                }
            ])
            .returning(['id', 'name']);

        const developerIds = Object.fromEntries(
            developers.map(developer => [
                developer.name,
                developer.id
            ])
        );

        // 4. Create genres

        const genres = await trx('genres')
            .insert([
                { name: 'RPG' },
                { name: 'Action' },
                { name: 'Adventure' },
                { name: 'Strategy' },
                { name: 'Simulation' },
                { name: 'Indie' }
            ])
            .returning(['id', 'name']);

        const genreIds = Object.fromEntries(
            genres.map(genre => [genre.name, genre.id])
        );

        // 5. Create games

        const games = await trx('games')
            .insert([
                {
                    developer_id: developerIds['Northlight Studio'],
                    title: 'Shadow Kingdom',
                    description: 'Fantasy role-playing adventure.',
                    price: '399.00',
                    release_date: '2024-05-10',
                    is_active: true,
                    created_at: initialDate
                },
                {
                    developer_id: developerIds['Northlight Studio'],
                    title: 'Neon District',
                    description: 'Futuristic open-world action RPG.',
                    price: '899.00',
                    release_date: '2025-03-15',
                    is_active: true,
                    created_at: initialDate
                },
                {
                    developer_id: developerIds['Pixel Forge'],
                    title: 'Lost Islands',
                    description: 'Exploration and discovery adventure.',
                    price: '199.00',
                    release_date: '2023-08-20',
                    is_active: true,
                    created_at: initialDate
                },
                {
                    developer_id: developerIds['Blue Horizon'],
                    title: 'Empire Builder',
                    description: 'Economic and city-building strategy.',
                    price: '599.00',
                    release_date: '2025-02-12',
                    is_active: true,
                    created_at: initialDate
                },
                {
                    developer_id: developerIds['Moonrise Games'],
                    title: 'Starlight Runner',
                    description: 'Fast-paced independent action game.',
                    price: '299.00',
                    release_date: '2024-09-18',
                    is_active: true,
                    created_at: initialDate
                },
                {
                    developer_id: developerIds['Pixel Forge'],
                    title: 'Cozy Valley',
                    description: 'Relaxing farming simulation.',
                    price: '0.00',
                    release_date: '2024-11-05',
                    is_active: true,
                    created_at: initialDate
                },
                {
                    developer_id: developerIds['Blue Horizon'],
                    title: 'Beyond Earth',
                    description: 'Space exploration strategy game.',
                    price: '499.00',
                    release_date: '2025-06-25',
                    is_active: true,
                    created_at: initialDate
                },
                {
                    developer_id: developerIds['Moonrise Games'],
                    title: 'Midnight Arena',
                    description: 'Classic action game.',
                    price: '149.00',
                    release_date: '2022-04-08',
                    is_active: false,
                    created_at: initialDate
                }
            ])
            .returning(['id', 'title', 'price']);

        const gameByTitle = Object.fromEntries(
            games.map(game => [game.title, game])
        );

        // 6. Connect games and genres

        const gameGenres = {
            'Shadow Kingdom': ['RPG', 'Adventure'],
            'Neon District': ['RPG', 'Action'],
            'Lost Islands': ['Indie', 'Adventure'],
            'Empire Builder': ['Strategy', 'Simulation'],
            'Starlight Runner': ['Action', 'Indie'],
            'Cozy Valley': ['Simulation', 'Indie'],
            'Beyond Earth': ['Strategy', 'Adventure'],
            'Midnight Arena': ['Action']
        };

        const genreRelations = [];

        for (const [title, names] of Object.entries(gameGenres)) {
            for (const name of names) {
                genreRelations.push({
                    game_id: gameByTitle[title].id,
                    genre_id: genreIds[name]
                });
            }
        }

        await trx('game_genres').insert(genreRelations);

        // 7. Prepare demonstration orders

        const demoOrders = [
            {
                username: 'alex',
                status: 'paid',
                date: '2026-10-05T12:00:00Z',
                games: ['Shadow Kingdom', 'Neon District']
            },
            {
                username: 'victoria',
                status: 'paid',
                date: '2026-10-10T14:00:00Z',
                games: ['Neon District', 'Empire Builder']
            },
            {
                username: 'max',
                status: 'paid',
                date: '2026-10-18T15:00:00Z',
                games: ['Shadow Kingdom', 'Starlight Runner']
            },
            {
                username: 'alex',
                status: 'paid',
                date: '2026-11-02T10:00:00Z',
                games: ['Lost Islands']
            },
            {
                username: 'anna',
                status: 'paid',
                date: '2026-11-08T11:00:00Z',
                games: ['Empire Builder', 'Cozy Valley']
            },
            {
                username: 'daniel',
                status: 'paid',
                date: '2026-11-12T16:00:00Z',
                games: ['Neon District']
            },
            {
                username: 'victoria',
                status: 'pending',
                date: '2026-11-20T12:00:00Z',
                games: ['Lost Islands', 'Beyond Earth']
            },
            {
                username: 'max',
                status: 'cancelled',
                date: '2026-11-22T13:00:00Z',
                games: ['Cozy Valley']
            }
        ];

        // 8. Create orders, items, payments and library entries

        for (const demoOrder of demoOrders) {
            const userId = userIds[demoOrder.username];

            const [order] = await trx('orders')
                .insert({
                    user_id: userId,
                    status: demoOrder.status,
                    created_at: demoOrder.date
                })
                .returning('id');

            const orderItems = demoOrder.games.map(title => ({
                order_id: order.id,
                game_id: gameByTitle[title].id,
                unit_price: gameByTitle[title].price
            }));

            await trx('order_items').insert(orderItems);

            if (demoOrder.status === 'paid') {

                const total = await trx('order_items')
                    .where('order_id', order.id)
                    .sum({ amount: 'unit_price' })
                    .first();

                await trx('payments').insert({
                    order_id: order.id,
                    amount: total.amount,
                    paid_at: demoOrder.date
                });

                const libraryEntries = demoOrder.games.map(
                    title => ({
                        user_id: userId,
                        game_id: gameByTitle[title].id,
                        acquired_at: demoOrder.date
                    })
                );

                await trx('library_entries')
                    .insert(libraryEntries);
            }
        }

        // 9. Create reviews

        await trx('reviews').insert([
            {
                user_id: userIds.alex,
                game_id: gameByTitle['Shadow Kingdom'].id,
                rating: 5,
                comment: 'Excellent story and atmosphere.',
                created_at: '2026-10-15T12:00:00Z'
            },
            {
                user_id: userIds.alex,
                game_id: gameByTitle['Lost Islands'].id,
                rating: 4,
                comment: 'Beautiful world and exploration.',
                created_at: '2026-11-05T12:00:00Z'
            },
            {
                user_id: userIds.victoria,
                game_id: gameByTitle['Neon District'].id,
                rating: 5,
                comment: 'Great gameplay and world design.',
                created_at: '2026-10-20T12:00:00Z'
            },
            {
                user_id: userIds.max,
                game_id: gameByTitle['Starlight Runner'].id,
                rating: 3,
                comment: 'Interesting but rather short.',
                created_at: '2026-10-25T12:00:00Z'
            },
            {
                user_id: userIds.anna,
                game_id: gameByTitle['Cozy Valley'].id,
                rating: 5,
                comment: 'Relaxing and enjoyable game.',
                created_at: '2026-11-10T12:00:00Z'
            },
            {
                user_id: userIds.daniel,
                game_id: gameByTitle['Neon District'].id,
                rating: 4,
                comment: 'Good game with an interesting world.',
                created_at: '2026-11-18T12:00:00Z'
            }
        ]);
    });

    console.log('GameHub demo data inserted successfully.');
};