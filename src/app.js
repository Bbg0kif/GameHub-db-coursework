const express = require('express');
const db = require('./config/database');
const orderRoutes = require('./routes/orderRoutes');
const errorHandler = require('./middleware/errorHandler');
const userRoutes = require('./routes/userRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const gameRoutes = require('./routes/gameRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./config/swagger');

const app = express();

app.use(express.json());

app.get('/openapi.json', (req, res) => {
    res.status(200).json(swaggerDocument);
});

app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, {
        customSiteTitle: 'GameHub API Documentation',

        swaggerOptions: {
            docExpansion: 'none',
            displayRequestDuration: true,
            filter: true,
            validatorUrl: null
        }
    })
);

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

app.use('/api/orders', orderRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use((req, res) => {
    res.status(404).json({
        error: 'Route not found'
    });
});

app.use(errorHandler);

module.exports = app;