const express = require('express');
const db = require('./config/database');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
    res.status(200).json({
        name: 'GameHub API',
        version: '1.0.0',
        description: 'Digital video game distribution platform'
    });
});

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        service: 'GameHub API'
    });
});

app.get('/health/db', async (req, res) => {
    try {
        const result = await db.raw(
            'SELECT current_database() AS database'
        );

        res.status(200).json({
            status: 'ok',
            database: result.rows[0].database
        });

    } catch (error) {
        console.error('Database connection failed');

        res.status(503).json({
            status: 'error',
            message: 'Database connection failed'
        });
    }
});

module.exports = app;