-- GameHub database performance analysis

-- 1. Verify existing indexes

SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
    AND LEFT(indexname, 4) = 'idx_'
ORDER BY tablename;


-- 2. Game catalog filtering

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, price
FROM games
WHERE is_active = TRUE
    AND price <= 500
ORDER BY price, id
LIMIT 10;


-- 3. User order history

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, status, created_at
FROM orders
WHERE user_id = 1
ORDER BY created_at DESC
LIMIT 20;


-- 4. Game genre filtering

EXPLAIN (ANALYZE, BUFFERS)
SELECT g.id, g.title, g.price
FROM games g
JOIN game_genres gg
    ON g.id = gg.game_id
WHERE gg.genre_id = 1
    AND g.is_active = TRUE;


-- 5. Developer revenue analysis

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    d.name,
    COUNT(*) AS copies_sold,
    SUM(oi.unit_price) AS revenue
FROM developers d
JOIN games g ON d.id = g.developer_id
JOIN order_items oi ON g.id = oi.game_id
JOIN orders o ON oi.order_id = o.id
JOIN payments p ON o.id = p.order_id
WHERE o.status = 'paid'
GROUP BY d.id, d.name
ORDER BY revenue DESC;


-- 6. Controlled index performance experiment
-- Uses only temporary synthetic data.

BEGIN;

CREATE TEMP TABLE gamehub_perf_games (
    id INTEGER PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    price NUMERIC(10, 2) NOT NULL
) ON COMMIT DROP;

INSERT INTO gamehub_perf_games (id, title, price)
SELECT
    n,
    'Benchmark Game ' || n,
    (n % 10000)::numeric
FROM GENERATE_SERIES(1, 100000) AS s(n);

ANALYZE gamehub_perf_games;


-- Query execution without a price index

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, price
FROM gamehub_perf_games
WHERE price <= 10;


-- Create a price index

CREATE INDEX idx_perf_games_price
    ON gamehub_perf_games(price);

ANALYZE gamehub_perf_games;


-- Execute the same query with the index available

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, price
FROM gamehub_perf_games
WHERE price <= 10;


-- Remove temporary changes

ROLLBACK;