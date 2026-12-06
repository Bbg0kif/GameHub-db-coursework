const id = {
    type: 'integer',
    minimum: 1,
    maximum: 2147483647
};

const money = {
    type: 'string',
    example: '399.00'
};

const count = {
    type: 'string',
    example: '2'
};

const dateTime = {
    type: 'string',
    format: 'date-time'
};

const orderStatus = {
    type: 'string',
    enum: ['pending', 'paid', 'cancelled']
};

function object(properties) {
    return {
        type: 'object',
        properties
    };
}

function array(items) {
    return {
        type: 'array',
        items
    };
}

function nullable(schema) {
    return {
        ...schema,
        nullable: true
    };
}

function queryParam(name, description, schema) {
    return {
        name,
        in: 'query',
        description,
        required: false,
        schema
    };
}

function pathParam(name, description) {
    return {
        name,
        in: 'path',
        description,
        required: true,
        schema: id
    };
}

function jsonResponse(description, schema) {
    return {
        description,
        content: {
            'application/json': {
                schema
            }
        }
    };
}

const errorSchema = object({
    error: {
        type: 'string',
        example: 'User not found'
    }
});

const errorMessages = {
    400: 'Invalid request parameters',
    404: 'Resource not found',
    409: 'Business rule violation or conflict',
    500: 'Internal server error'
};

function responses(code, description, schema, errors = []) {
    const result = {
        [code]: jsonResponse(description, schema)
    };

    for (const status of errors) {
        result[status] = jsonResponse(
            errorMessages[status],
            errorSchema
        );
    }

    return result;
}

const pagination = [
    queryParam('limit', 'Maximum number of records', {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 20
    }),

    queryParam('offset', 'Number of records to skip', {
        type: 'integer',
        minimum: 0,
        maximum: 2147483647,
        default: 0
    })
];

function itemsResponse(schema) {
    return object({
        items: array(schema)
    });
}

function paginatedResponse(schema) {
    return object({
        items: array(schema),
        limit: { type: 'integer' },
        offset: { type: 'integer' }
    });
}

const order = object({
    id,
    user_id: id,
    status: orderStatus,
    created_at: dateTime
});

const orderItem = object({
    order_id: id,
    game_id: id,
    unit_price: money
});

const payment = object({
    id,
    order_id: id,
    amount: money,
    paid_at: dateTime
});

const libraryEntry = object({
    user_id: id,
    game_id: id,
    acquired_at: dateTime
});

const game = object({
    id,
    title: { type: 'string' },
    description: nullable({ type: 'string' }),
    price: money,
    release_date: nullable({ type: 'string' }),
    developer: { type: 'string' }
});

const libraryGame = object({
    game_id: id,
    title: { type: 'string' },
    is_active: { type: 'boolean' },
    developer: { type: 'string' },
    acquired_at: dateTime
});

const orderHistory = object({
    id,
    status: orderStatus,
    created_at: dateTime,
    total_amount: money,
    payment_amount: nullable(money),
    paid_at: nullable(dateTime)
});

const swaggerDocument = {
    openapi: '3.0.3',

    info: {
        title: 'GameHub API',
        version: '1.0.0',
        description:
            'Digital video game distribution platform. '
            + 'Database course project using Node.js, '
            + 'PostgreSQL, Knex.js and Docker. '
            + 'Payments are simulated. '
            + 'For local educational use only.'
    },

    servers: [
        {
            url: '/',
            description: 'Local GameHub API'
        }
    ],

    tags: [
        { name: 'System', description: 'Service status' },
        { name: 'Games', description: 'Game catalog' },
        { name: 'Orders', description: 'Order operations' },
        { name: 'Users', description: 'User operations' },
        { name: 'Reviews', description: 'Review operations' },
        { name: 'Analytics', description: 'Analytical SQL queries' }
    ],

    paths: {
        '/': {
            get: {
                tags: ['System'],
                summary: 'Get API information',
                responses: responses(
                    200,
                    'API information',
                    object({
                        name: {
                            type: 'string',
                            example: 'GameHub API'
                        },
                        version: {
                            type: 'string',
                            example: '1.0.0'
                        },
                        description: { type: 'string' }
                    })
                )
            }
        },

        '/health': {
            get: {
                tags: ['System'],
                summary: 'Check API availability',
                responses: responses(
                    200,
                    'API is available',
                    object({
                        status: {
                            type: 'string',
                            example: 'ok'
                        },
                        service: {
                            type: 'string',
                            example: 'GameHub API'
                        }
                    })
                )
            }
        },

        '/health/db': {
            get: {
                tags: ['System'],
                summary: 'Check PostgreSQL connection',
                responses: {
                    200: jsonResponse(
                        'Database is available',
                        object({
                            status: {
                                type: 'string',
                                example: 'ok'
                            },
                            database: {
                                type: 'string',
                                example: 'gamehub'
                            }
                        })
                    ),

                    503: jsonResponse(
                        'Database is unavailable',
                        object({
                            status: {
                                type: 'string',
                                example: 'error'
                            },
                            message: {
                                type: 'string',
                                example: 'Database connection failed'
                            }
                        })
                    )
                }
            }
        },

        '/api/games': {
            get: {
                tags: ['Games'],
                summary: 'Get active games',
                description:
                    'Search, filter, sort and paginate the game catalog.',

                parameters: [
                    queryParam('search', 'Search by game title', {
                        type: 'string',
                        maxLength: 200
                    }),

                    queryParam('genreId', 'Genre identifier', id),

                    queryParam('minPrice', 'Minimum price', {
                        type: 'string',
                        pattern: '^\\d{1,8}(\\.\\d{1,2})?$'
                    }),

                    queryParam('maxPrice', 'Maximum price', {
                        type: 'string',
                        pattern: '^\\d{1,8}(\\.\\d{1,2})?$'
                    }),

                    queryParam('sort', 'Sorting method', {
                        type: 'string',
                        enum: [
                            'title',
                            'price_asc',
                            'price_desc'
                        ],
                        default: 'title'
                    }),

                    ...pagination
                ],

                responses: responses(
                    200,
                    'Game catalog',
                    paginatedResponse(game),
                    [400, 500]
                )
            }
        },

        '/api/orders': {
            post: {
                tags: ['Orders'],
                summary: 'Create a new order',
                description:
                    'Creates an order and its items in one transaction.',

                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['userId', 'gameIds'],
                                properties: {
                                    userId: id,

                                    gameIds: {
                                        type: 'array',
                                        items: id,
                                        minItems: 1,
                                        maxItems: 100,
                                        uniqueItems: true
                                    }
                                }
                            },

                            example: {
                                userId: 1,
                                gameIds: [4, 7]
                            }
                        }
                    }
                },

                responses: responses(
                    201,
                    'Order created successfully',
                    object({
                        ...order.properties,
                        items: array(orderItem),
                        total_amount: money
                    }),
                    [400, 404, 409, 500]
                )
            }
        },

        '/api/orders/{id}/pay': {
            post: {
                tags: ['Orders'],
                summary: 'Pay a pending order',
                description:
                    'Simulates payment, adds games to the library '
                    + 'and updates the order status in one transaction.',

                parameters: [
                    pathParam('id', 'Order identifier')
                ],

                responses: responses(
                    200,
                    'Order paid successfully',
                    object({
                        ...order.properties,
                        payment,
                        library_entries: array(libraryEntry)
                    }),
                    [400, 404, 409, 500]
                )
            }
        },

        '/api/orders/{id}/cancel': {
            patch: {
                tags: ['Orders'],
                summary: 'Cancel a pending order',

                parameters: [
                    pathParam('id', 'Order identifier')
                ],

                responses: responses(
                    200,
                    'Order cancelled successfully',
                    order,
                    [400, 404, 409, 500]
                )
            }
        },

        '/api/users/{id}': {
            delete: {
                tags: ['Users'],
                summary: 'Deactivate a user (Soft Delete)',
                description:
                    'Sets deleted_at without deleting historical records.',

                parameters: [
                    pathParam('id', 'User identifier')
                ],

                responses: responses(
                    200,
                    'User account deactivated',
                    object({
                        message: {
                            type: 'string',
                            example: 'User account deactivated'
                        },

                        user: object({
                            id,
                            username: { type: 'string' },
                            deleted_at: dateTime
                        })
                    }),
                    [400, 404, 409, 500]
                )
            }
        },

        '/api/users/{id}/library': {
            get: {
                tags: ['Users'],
                summary: 'Get user game library',

                parameters: [
                    pathParam('id', 'User identifier'),
                    ...pagination
                ],

                responses: responses(
                    200,
                    'User game library',
                    paginatedResponse(libraryGame),
                    [400, 404, 500]
                )
            }
        },

        '/api/users/{id}/orders': {
            get: {
                tags: ['Users'],
                summary: 'Get user order history',

                parameters: [
                    pathParam('id', 'User identifier'),

                    queryParam(
                        'status',
                        'Filter by order status',
                        orderStatus
                    ),

                    ...pagination
                ],

                responses: responses(
                    200,
                    'User order history',
                    paginatedResponse(orderHistory),
                    [400, 404, 500]
                )
            }
        },

        '/api/reviews/{userId}/{gameId}': {
            delete: {
                tags: ['Reviews'],
                summary: 'Delete a review (Hard Delete)',
                description:
                    'Permanently removes a review while preserving '
                    + 'the purchased game in the user library.',

                parameters: [
                    pathParam('userId', 'User identifier'),
                    pathParam('gameId', 'Game identifier')
                ],

                responses: responses(
                    200,
                    'Review deleted successfully',
                    object({
                        message: {
                            type: 'string',
                            example: 'Review deleted successfully'
                        },

                        review: object({
                            user_id: id,
                            game_id: id
                        })
                    }),
                    [400, 404, 409, 500]
                )
            }
        },

        '/api/analytics/developers': {
            get: {
                tags: ['Analytics'],
                summary: 'Get developer revenue',
                description:
                    'Uses JOIN, SUM, COUNT, GROUP BY and HAVING.',

                parameters: [
                    queryParam(
                        'minRevenue',
                        'Minimum total revenue in UAH',
                        {
                            type: 'string',
                            pattern: '^\\d{1,12}(\\.\\d{1,2})?$',
                            default: '0'
                        }
                    )
                ],

                responses: responses(
                    200,
                    'Developer revenue statistics',
                    itemsResponse(object({
                        developer_id: id,
                        developer: { type: 'string' },
                        games_sold: count,
                        copies_sold: count,
                        revenue: money
                    })),
                    [400, 500]
                )
            }
        },

        '/api/analytics/top-games': {
            get: {
                tags: ['Analytics'],
                summary: 'Get top-selling games by genre',
                description:
                    'Uses CTE and DENSE_RANK window function. '
                    + 'Games with equal sales share the same rank.',

                parameters: [
                    queryParam('top', 'Maximum sales rank', {
                        type: 'integer',
                        minimum: 1,
                        maximum: 20,
                        default: 3
                    })
                ],

                responses: responses(
                    200,
                    'Game popularity rankings',
                    itemsResponse(object({
                        genre_id: id,
                        genre: { type: 'string' },
                        game_id: id,
                        title: { type: 'string' },
                        copies_sold: count,
                        revenue: money,
                        sales_rank: count
                    })),
                    [400, 500]
                )
            }
        },

        '/api/analytics/monthly-sales': {
            get: {
                tags: ['Analytics'],
                summary: 'Get monthly sales statistics',
                description:
                    'Uses CTE, DATE_TRUNC, GENERATE_SERIES and LAG.',

                responses: responses(
                    200,
                    'Monthly revenue and growth statistics',
                    itemsResponse(object({
                        month: {
                            type: 'string',
                            example: '2026-10'
                        },
                        order_count: count,
                        revenue: money,
                        previous_revenue: nullable(money),
                        growth_percent: nullable({
                            type: 'string',
                            example: '-51.43'
                        })
                    })),
                    [500]
                )
            }
        },

        '/api/analytics/customers': {
            get: {
                tags: ['Analytics'],
                summary: 'Get customer activity statistics',
                description:
                    'Uses LEFT JOIN, aggregation, CTE and CASE.',

                parameters: [
                    queryParam(
                        'minOrders',
                        'Minimum number of paid orders',
                        {
                            type: 'integer',
                            minimum: 0,
                            maximum: 2147483647,
                            default: 0
                        }
                    )
                ],

                responses: responses(
                    200,
                    'Customer activity statistics',
                    itemsResponse(object({
                        user_id: id,
                        username: { type: 'string' },
                        is_active: { type: 'boolean' },
                        order_count: count,
                        total_spent: money,
                        average_order_value: money,

                        customer_tier: {
                            type: 'string',
                            enum: [
                                'frequent',
                                'returning',
                                'occasional',
                                'no_purchases'
                            ]
                        }
                    })),
                    [400, 500]
                )
            }
        }
    }
};

module.exports = swaggerDocument;