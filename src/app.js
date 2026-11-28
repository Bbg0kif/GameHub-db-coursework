const express = require('express');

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

module.exports = app;