# Аналітичні SQL-запити GameHub

## 1. Загальна інформація

Аналітичні запити призначені для аналізу продажів
відеоігор, доходів розробників, популярності ігор
та купівельної активності користувачів.

Реалізація запитів знаходиться у файлі
[analyticsRepository.js](../src/repositories/analyticsRepository.js).

Запити виконуються через Knex.js із використанням
параметризованого методу raw().

У наведених нижче SQL-прикладах параметри замінено
конкретними значеннями, щоб запити можна було
виконати безпосередньо у PostgreSQL.

Усі фінансові показники виражені у гривнях.

## 2. Аналіз доходів розробників

### Бізнес-питання

Які розробники отримали найбільший валовий дохід
від продажу своїх відеоігор?

### API

GET /api/analytics/developers?minRevenue=0

### SQL-запит

```sql
SELECT
    d.id AS developer_id,
    d.name AS developer,
    COUNT(DISTINCT g.id) AS games_sold,
    COUNT(*) AS copies_sold,
    SUM(oi.unit_price) AS revenue
FROM developers d
JOIN games g ON d.id = g.developer_id
JOIN order_items oi ON g.id = oi.game_id
JOIN orders o ON oi.order_id = o.id
JOIN payments p ON o.id = p.order_id
WHERE o.status = 'paid'
GROUP BY d.id, d.name
HAVING SUM(oi.unit_price) >= 0::numeric
ORDER BY revenue DESC, d.id ASC;
```

### Пояснення

- JOIN об'єднує п'ять пов'язаних таблиць.
- WHERE відбирає оплачені замовлення.
- COUNT(DISTINCT) визначає кількість різних проданих ігор.
- COUNT(*) визначає кількість проданих копій.
- SUM обчислює дохід розробника.
- GROUP BY групує продажі за розробниками.
- HAVING фільтрує групи за мінімальним доходом.
- ORDER BY сортує результати за спаданням доходу.

Для розрахунку використовується історична ціна
order_items.unit_price, а не поточна ціна каталогу.

Дохід розраховується без урахування комісій та податків.

### Очікуваний результат на демонстраційних даних

| Developer | Games sold | Copies sold | Revenue |
|---|---:|---:|---:|
| Northlight Studio | 2 | 5 | 3495.00 |
| Blue Horizon | 1 | 2 | 1198.00 |
| Moonrise Games | 1 | 1 | 299.00 |
| Pixel Forge | 2 | 2 | 199.00 |

## 3. Рейтинг популярності ігор за жанрами

### Бізнес-питання

Які відеоігри мають найбільшу кількість продажів
у кожному жанрі?

### API

GET /api/analytics/top-games?top=3

### SQL-запит

```sql
WITH game_sales AS (
    SELECT
        oi.game_id,
        COUNT(*) AS copies_sold,
        SUM(oi.unit_price) AS revenue
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    JOIN payments p ON o.id = p.order_id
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
    JOIN games g ON gs.game_id = g.id
    JOIN game_genres gg ON g.id = gg.game_id
    JOIN genres ge ON gg.genre_id = ge.id
)
SELECT *
FROM ranked_games
WHERE sales_rank <= 3::integer
ORDER BY genre, sales_rank, title, game_id;
```

### Пояснення

- game_sales — CTE для агрегування продажів кожної гри.
- ranked_games — CTE для формування рейтингу за жанрами.
- PARTITION BY розділяє результати за жанрами.
- DENSE_RANK присвоює однакові ранги іграм
  з однаковою кількістю продажів.
- Зовнішній SELECT фільтрує отриманий рейтинг.

Ігри без оплачених покупок не включаються до рейтингу.

Одна гра може належати до декількох жанрів.
Тому доходи всіх рядків жанрового рейтингу
не можна підсумовувати для визначення доходу платформи.

### Приклад результату для жанру RPG

| Game | Copies sold | Revenue | Rank |
|---|---:|---:|---:|
| Neon District | 3 | 2697.00 | 1 |
| Shadow Kingdom | 2 | 798.00 | 2 |

## 4. Аналіз продажів за місяцями

### Бізнес-питання

Як змінюється дохід платформи від місяця до місяця?

### API

GET /api/analytics/monthly-sales

### SQL-запит

```sql
WITH monthly AS (
    SELECT
        DATE_TRUNC(
            'month',
            p.paid_at AT TIME ZONE 'UTC'
        ) AS month,
        COUNT(*) AS order_count,
        SUM(p.amount) AS revenue
    FROM payments p
    JOIN orders o ON p.order_id = o.id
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
    LEFT JOIN monthly m ON c.month = m.month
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
```

### Пояснення

- DATE_TRUNC групує платежі за календарними місяцями UTC.
- SUM обчислює місячний дохід.
- GENERATE_SERIES формує послідовність місяців.
- LEFT JOIN та COALESCE забезпечують відображення
  місяців без продажів.
- LAG отримує дохід попереднього місяця.
- NULLIF запобігає діленню на нуль.
- ROUND округлює відсоток зміни до двох знаків.

### Очікуваний результат

| Month | Orders | Revenue | Previous revenue | Growth (%) |
|---|---:|---:|---:|---:|
| 2026-10 | 3 | 3494.00 | NULL | NULL |
| 2026-11 | 3 | 1697.00 | 3494.00 | -51.43 |

Відсутність попереднього місяця або нульовий дохід
попереднього місяця означає, що відсоток зміни
не визначений і повертається як NULL.

## 5. Аналіз купівельної активності користувачів

### Бізнес-питання

Які користувачі витрачають найбільше коштів
та як часто вони здійснюють покупки?

### API

GET /api/analytics/customers?minOrders=0

### SQL-запит

```sql
WITH customer_stats AS (
    SELECT
        u.id AS user_id,
        u.username,
        u.deleted_at IS NULL AS is_active,
        COUNT(p.id) AS order_count,
        COALESCE(SUM(p.amount), 0.00) AS total_spent,
        COALESCE(
            ROUND(AVG(p.amount), 2), 0.00
        ) AS average_order_value
    FROM users u
    LEFT JOIN orders o
        ON u.id = o.user_id
        AND o.status = 'paid'
    LEFT JOIN payments p ON o.id = p.order_id
    GROUP BY u.id, u.username, u.deleted_at
    HAVING COUNT(p.id) >= 0::integer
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
```

### Пояснення

- LEFT JOIN зберігає користувачів без покупок.
- COUNT(p.id) підраховує оплачені замовлення.
- SUM обчислює загальну суму витрат.
- AVG обчислює середню вартість замовлення.
- HAVING фільтрує користувачів за кількістю покупок.
- CASE класифікує користувачів за активністю.
- COALESCE замінює відсутні фінансові показники нулями.

Деактивовані користувачі залишаються в аналітиці,
оскільки історія їхніх покупок зберігається.

### Очікуваний результат

| Username | Orders | Total spent | Average order | Tier |
|---|---:|---:|---:|---|
| victoria | 1 | 1498.00 | 1498.00 | occasional |
| alex | 2 | 1497.00 | 748.50 | returning |
| daniel | 1 | 899.00 | 899.00 | occasional |
| max | 1 | 698.00 | 698.00 | occasional |
| anna | 1 | 599.00 | 599.00 | occasional |

## 6. Безпека SQL-запитів

Параметри minRevenue, top та minOrders проходять
валідацію перед виконанням запитів.

Для передавання значень використовуються параметри
Knex.js, а не конкатенація SQL-рядків.

Це дозволяє запобігати SQL-ін'єкціям.

API призначений для локальної навчальної демонстрації
та не має повноцінної системи автентифікації.

## 7. Тестування

Інтеграційні тести аналітичних операцій розташовані
у файлі:

[analytics.test.js](../tests/integration/analytics.test.js)

Тести перевіряють:

- правильність розрахунку доходів;
- фільтрацію результатів;
- коректність рейтингів;
- обробку однакових позицій рейтингу;
- розрахунок місячних доходів;
- розрахунок купівельної активності;
- обробку некоректних параметрів.

Для тестування використовується окрема база gamehub_test.

## 8. Висновок

Реалізовані аналітичні запити забезпечують
отримання інформації про фінансові результати,
популярність відеоігор та активність користувачів.

Використання CTE, агрегатних і віконних функцій,
JOIN, GROUP BY та HAVING дозволяє вирішувати
складні бізнес-завдання засобами PostgreSQL.