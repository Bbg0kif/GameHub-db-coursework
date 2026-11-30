require('dotenv').config({ quiet: true });

module.exports = {
    development: {
        client: 'pg',

        connection: {
            host: process.env.DB_HOST || '127.0.0.1',
            port: Number(process.env.DB_PORT || 5433),
            database: process.env.DB_NAME || 'gamehub',
            user: process.env.DB_USER || 'gamehub',
            password: process.env.DB_PASSWORD
        },

        pool: {
            min: 0,
            max: 10
        },

        acquireConnectionTimeout: 5000,

        migrations: {
            directory: './migrations',
            tableName: 'knex_migrations'
        },

        seeds: {
            directory: './seeds'
        }
    }
};