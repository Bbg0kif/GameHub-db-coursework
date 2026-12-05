const db = require('../config/database');

// 1. Developer revenue analysis

async function getDeveloperRevenue(minRevenue) {
    const result = await db.raw(`
        SELECT
            d.id AS developer_id,
            d.name AS developer,
            COUNT(DISTINCT g.id) AS games_sold,
            COUNT(*) AS copies_sold,
            SUM(oi.unit_price) AS revenue
        FROM developers d
        JOIN games g
            ON d.id = g.developer_id
        JOIN order_items oi
            ON g.id = oi.game_id
        JOIN orders o
            ON oi.order_id = o.id
        JOIN payments p
            ON o.id = p.order_id
        WHERE o.status = 'paid'
        GROUP BY d.id, d.name
        HAVING SUM(oi.unit_price) >= ?::numeric
        ORDER BY revenue DESC, d.id ASC;
    `, [minRevenue]);

    return result.rows;
}

// 2. Top games by genre

async function getTopGamesByGenre(top) {
    const result = await db.raw(`
        WITH game_sales AS (
            SELECT
                oi.game_id,
                COUNT(*) AS copies_sold,
                SUM(oi.unit_price) AS revenue
            FROM order_items oi
            JOIN orders o
                ON oi.order_id = o.id
            JOIN payments p
                ON o.id = p.order_id
            WHERE o.status = 'paid'
            GROUP BY oi.game_id
        ),
        ranked_games AS (
            SELECT
                ge.id AS genre_id,
                ge.name AS genre,
                g.id AS game_id,
                g.title,
                gs.copies_sold,
                gs.revenue,
                DENSE_RANK() OVER (
                    PARTITION BY ge.id
                    ORDER BY gs.copies_sold DESC
                ) AS sales_rank
            FROM game_sales gs
            JOIN games g
                ON gs.game_id = g.id
            JOIN game_genres gg
                ON g.id = gg.game_id
            JOIN genres ge
                ON gg.genre_id = ge.id
        )
        SELECT *
        FROM ranked_games
        WHERE sales_rank <= ?::integer
        ORDER BY genre, sales_rank, title, game_id;
    `, [top]);

    return result.rows;
}

// 3. Monthly sales analysis

async function getMonthlySales() {
    const result = await db.raw(`
        WITH monthly AS (
            SELECT
                DATE_TRUNC(
                    'month',
                    p.paid_at AT TIME ZONE 'UTC'
                ) AS month,
                COUNT(*) AS order_count,
                SUM(p.amount) AS revenue
            FROM payments p
            JOIN orders o
                ON p.order_id = o.id
            WHERE o.status = 'paid'
            GROUP BY 1
        ),
        calendar AS (
            SELECT GENERATE_SERIES(
                MIN(month),
                MAX(month),
                INTERVAL '1 month'
            ) AS month
            FROM monthly
        ),
        filled AS (
            SELECT
                c.month,
                COALESCE(m.order_count, 0) AS order_count,
                COALESCE(m.revenue, 0.00) AS revenue
            FROM calendar c
            LEFT JOIN monthly m
                ON c.month = m.month
        ),
        compared AS (
            SELECT
                month,
                order_count,
                revenue,
                LAG(revenue) OVER (
                    ORDER BY month
                ) AS previous_revenue
            FROM filled
        )
        SELECT
            TO_CHAR(month, 'YYYY-MM') AS month,
            order_count,
            revenue,
            previous_revenue,
            ROUND(
                (revenue - previous_revenue) * 100
                / NULLIF(previous_revenue, 0),
                2
            ) AS growth_percent
        FROM compared
        ORDER BY month;
    `);

    return result.rows;
}

// 4. Customer activity analysis

async function getCustomerActivity(minOrders) {
    const result = await db.raw(`
        WITH customer_stats AS (
            SELECT
                u.id AS user_id,
                u.username,
                u.deleted_at IS NULL AS is_active,
                COUNT(p.id) AS order_count,
                COALESCE(
                    SUM(p.amount), 0.00
                ) AS total_spent,
                COALESCE(
                    ROUND(AVG(p.amount), 2), 0.00
                ) AS average_order_value
            FROM users u
            LEFT JOIN orders o
                ON u.id = o.user_id
                AND o.status = 'paid'
            LEFT JOIN payments p
                ON o.id = p.order_id
            GROUP BY u.id, u.username, u.deleted_at
            HAVING COUNT(p.id) >= ?::integer
        )
        SELECT
            *,
            CASE
                WHEN order_count >= 3 THEN 'frequent'
                WHEN order_count = 2 THEN 'returning'
                WHEN order_count = 1 THEN 'occasional'
                ELSE 'no_purchases'
            END AS customer_tier
        FROM customer_stats
        ORDER BY total_spent DESC, user_id ASC;
    `, [minOrders]);

    return result.rows;
}

module.exports = {
    getDeveloperRevenue,
    getTopGamesByGenre,
    getMonthlySales,
    getCustomerActivity
};