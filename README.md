# GameHub

## Курсова робота з дисципліни «Бази даних»

**Тема:** Система цифрової дистрибуції відеоігор
та управління бібліотекою користувача.

**Виконала:** Бескровна Олександра Вікторівна.

**Група:** ІМ-51.

**Формат виконання:** індивідуальна курсова робота.

## 1. Опис проєкту

GameHub - backend-додаток для цифрової дистрибуції
відеоігор, який забезпечує управління каталогом ігор,
користувачами, замовленнями, платежами, особистими
бібліотеками та відгуками.

Взаємодія з базою даних здійснюється через REST API.
Для інтерактивної демонстрації функціоналу
використовується Swagger UI.

## 2. Мета проєкту

Розробити нормалізовану реляційну базу даних
та програмний додаток для взаємодії з нею.

Основні завдання:

- проєктування бази даних у третій нормальній формі;
- забезпечення цілісності даних;
- реалізація транзакційних операцій;
- реалізація Hard Delete та Soft Delete;
- виконання простих та складних SQL-запитів;
- оптимізація запитів за допомогою індексів;
- автоматизоване тестування;
- контейнеризація додатку.

## 3. Технологічний стек

| Технологія | Призначення |
|---|---|
| JavaScript | Мова програмування |
| Node.js | Середовище виконання |
| Express.js | Реалізація REST API |
| PostgreSQL 17 | Реляційна СУБД |
| Knex.js | SQL Query Builder та міграції |
| Docker | Контейнеризація |
| Docker Compose | Управління контейнерами |
| Jest | Автоматизоване тестування |
| Supertest | Тестування HTTP-запитів |
| Swagger UI | Інтерактивна документація API |
| Git та GitHub | Контроль версій |

## 4. Основний функціонал

### Замовлення

- Створення замовлення з декількома іграми.
- Фіксація ціни гри на момент замовлення.
- Оплата замовлення.
- Скасування неоплаченого замовлення.
- Автоматичне додавання придбаних ігор до бібліотеки.
- Запобігання повторній оплаті та повторним покупкам.

### Каталог ігор

- Перегляд активних ігор.
- Пошук за назвою.
- Фільтрація за жанром та ціною.
- Сортування результатів.
- Пагінація.

### Користувачі

- Перегляд бібліотеки придбаних ігор.
- Перегляд історії замовлень.
- Фільтрація замовлень за статусом.
- М'яке видалення користувачів (Soft Delete).
- Збереження історії покупок.

### Відгуки

- Зберігання відгуків на придбані ігри.
- Перевірка допустимих оцінок.
- Фізичне видалення відгуків (Hard Delete).

### Аналітика

- Аналіз доходів розробників.
- Рейтинг популярності ігор за жанрами.
- Аналіз місячних продажів.
- Аналіз купівельної активності користувачів.

## 5. Структура бази даних

База даних містить 10 таблиць предметної області.

| Таблиця | Призначення |
|---|---|
| users | Користувачі |
| developers | Розробники відеоігор |
| games | Каталог ігор |
| genres | Жанри |
| game_genres | Зв'язки ігор та жанрів |
| orders | Замовлення |
| order_items | Позиції замовлень |
| payments | Платежі |
| library_entries | Бібліотеки користувачів |
| reviews | Відгуки |

Схему спроєктовано відповідно до третьої
нормальної форми (3НФ).

Цілісність даних забезпечується за допомогою:

- PRIMARY KEY;
- FOREIGN KEY;
- UNIQUE;
- NOT NULL;
- CHECK;
- складених ключів;
- ON DELETE CASCADE;
- ON DELETE RESTRICT.

У базі даних створено п'ять додаткових індексів для оптимізації SQL-запитів.

## 6. ER-діаграма

[Переглянути ER-діаграму](docs/er-diagram.md).

[Детальний опис схеми бази даних](docs/schema.md).

## 7. Архітектура додатку

Додаток має багатошарову архітектуру:

HTTP Request → Routes → Controllers →
Validation → Services → Repositories → PostgreSQL.

Розподіл відповідальності між шарами забезпечує
зручність супроводу та тестування додатку.

Для операцій створення, оплати та скасування
замовлень використовуються транзакції.

Для запобігання конфліктам конкурентних операцій
використовується песимістичне блокування
SELECT FOR UPDATE.

## 8. Структура репозиторію

```text
GameHub-db-coursework/
├── docs/
├── migrations/
├── seeds/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── errors/
│   ├── middleware/
│   ├── repositories/
│   ├── routes/
│   ├── services/
│   ├── validators/
│   ├── app.js
│   └── server.js
├── tests/
│   ├── integration/
│   └── unit/
├── .dockerignore
├── .env.example
├── .gitignore
├── docker-compose.yml
├── Dockerfile
├── knexfile.js
├── package.json
├── package-lock.json
└── README.md
```

### Призначення каталогів

| Каталог | Призначення |
|---|---|
| docs/ | Документація проєкту |
| migrations/ | Створення та зміна схеми бази даних |
| seeds/ | Заповнення демонстраційними даними |
| src/config/ | Конфігурація PostgreSQL та Swagger |
| src/routes/ | Маршрути REST API |
| src/controllers/ | Обробка HTTP-запитів |
| src/validators/ | Валідація вхідних даних |
| src/services/ | Бізнес-логіка та транзакції |
| src/repositories/ | Доступ до бази даних |
| src/errors/ | Класи програмних помилок |
| src/middleware/ | Централізована обробка помилок |
| tests/integration/ | Інтеграційні тести |
| tests/unit/ | Модульні тести |

## 9. Встановлення та запуск

### Необхідне програмне забезпечення

- Git;
- Docker Desktop з Docker Compose.

Node.js та PostgreSQL запускаються в контейнерах,
тому їх локальне встановлення не є обов'язковим.

### 9.1. Клонування репозиторію

```powershell
git clone https://github.com/Bbg0kif/GameHub-db-coursework.git
cd GameHub-db-coursework
```

### 9.2. Налаштування змінних середовища

Створити файл .env на основі .env.example:

```powershell
Copy-Item .env.example .env
```

Файл .env не зберігається у Git-репозиторії.

### 9.3. Запуск контейнерів

```powershell
docker compose up -d --build
```

Перевірка стану контейнерів:

```powershell
docker compose ps
```

### 9.4. Застосування міграцій

```powershell
docker compose exec app npm run db:migrate
```

Перевірка стану міграцій:

```powershell
docker compose exec app npm run db:status
```

### 9.5. Заповнення демонстраційними даними

```powershell
docker compose exec app npm run db:seed
```

### 9.6. Перевірка роботи

- API: http://localhost:3000/
- Health Check: http://localhost:3000/health
- Database Health: http://localhost:3000/health/db
- Swagger UI: http://localhost:3000/api-docs/
- OpenAPI JSON: http://localhost:3000/openapi.json

## 10. Підключення через pgAdmin 4

Для перегляду PostgreSQL можна використовувати
pgAdmin 4 з параметрами з файлу .env.

Стандартні налаштування:

| Параметр | Значення |
|---|---|
| Host | 127.0.0.1 |
| Port | 5433 |
| Database | gamehub |
| Username | gamehub |
| Password | DB_PASSWORD з .env |

## 11. REST API

| Метод | Маршрут | Призначення |
|---|---|---|
| GET | / | Інформація про API |
| GET | /health | Перевірка сервера |
| GET | /health/db | Перевірка PostgreSQL |
| GET | /api/games | Каталог ігор |
| POST | /api/orders | Створення замовлення |
| POST | /api/orders/:id/pay | Оплата замовлення |
| PATCH | /api/orders/:id/cancel | Скасування замовлення |
| GET | /api/users/:id/library | Бібліотека користувача |
| GET | /api/users/:id/orders | Історія замовлень |
| DELETE | /api/users/:id | Soft Delete користувача |
| DELETE | /api/reviews/:userId/:gameId | Hard Delete відгуку |
| GET | /api/analytics/developers | Доходи розробників |
| GET | /api/analytics/top-games | Рейтинг ігор |
| GET | /api/analytics/monthly-sales | Місячні продажі |
| GET | /api/analytics/customers | Активність користувачів |

## 12. Приклади використання API

### Перегляд каталогу

```http
GET /api/games?maxPrice=500&sort=price_asc&limit=3
```

### Перегляд бібліотеки

```http
GET /api/users/1/library
```

### Створення замовлення

```http
POST /api/orders
Content-Type: application/json
```

Тіло запиту:

```json
{
    "userId": 1,
    "gameIds": [4, 7]
}
```

Приклад розрахований на початкові демонстраційні
дані. Для оплати або скасування використовується
ідентифікатор замовлення, повернений сервером.

POST, PATCH та DELETE-запити змінюють дані.

### Аналіз доходів розробників

```http
GET /api/analytics/developers?minRevenue=1000
```

### Аналіз місячних продажів

```http
GET /api/analytics/monthly-sales
```

## 13. Аналітичні SQL-запити

Реалізовано чотири складні аналітичні запити
з використанням:

- JOIN та LEFT JOIN;
- GROUP BY та HAVING;
- SUM, COUNT, AVG;
- CTE;
- DENSE_RANK;
- LAG;
- PARTITION BY;
- CASE;
- DATE_TRUNC;
- GENERATE_SERIES.

[Документація аналітичних запитів](docs/queries.md).

## 14. Автоматизоване тестування

Для інтеграційних тестів використовується окрема
база даних gamehub_test.

Під час першого налаштування необхідно створити
тестову базу даних:

```powershell
docker compose exec db psql -U gamehub -d postgres -c "CREATE DATABASE gamehub_test;"
```

Застосування міграцій:

```powershell
docker compose exec -e DB_NAME=gamehub_test app npm run db:migrate
```

Запуск усіх тестів:

```powershell
docker compose exec -e DB_NAME=gamehub_test -e RUN_DB_TESTS=1 app npm test
```

### Запуск окремого тестового файлу

Запуск модульних тестів валідації замовлень:

```powershell
docker compose exec app npm test -- tests/unit/orderValidator.test.js
```

Запуск інтеграційних тестів аналітичних запитів:

```powershell
docker compose exec -e DB_NAME=gamehub_test -e RUN_DB_TESTS=1 app npm test -- tests/integration/analytics.test.js
```

Запуск інтеграційних тестів операцій із замовленнями:

```powershell
docker compose exec -e DB_NAME=gamehub_test -e RUN_DB_TESTS=1 app npm test -- tests/integration/orders.test.js
```

Перевірка покриття:

```powershell
docker compose exec -e DB_NAME=gamehub_test -e RUN_DB_TESTS=1 app npm run test:coverage
```

Інтеграційні тести самостійно готують необхідні
тестові дані.

### Результати фінального тестування

| Показник | Результат |
|---|---:|
| Успішні набори тестів | 8 із 8 |
| Успішні тести | 68 із 68 |
| Неуспішні тести | 0 |
| Statements | 94.30% |
| Branches | 83.23% |
| Functions | 97.91% |
| Lines | 94.24% |

## 15. Оптимізація продуктивності

Для аналізу SQL-запитів використовується
EXPLAIN (ANALYZE, BUFFERS).

Проведено експеримент на тимчасовій таблиці
зі 100 000 синтетичних записів.

| Показник | Без індексу | З індексом |
|---|---:|---:|
| Execution Time | 8.074 ms | 0.108 ms |
| Знайдено записів | 110 | 110 |

У проведеному експерименті час виконання
зменшився на 98.66%, приблизно у 74.76 раза.

Фактичні результати можуть відрізнятися
залежно від обладнання та навантаження системи.

[SQL-файл для аналізу](docs/performance.sql).

[Документація тестування](docs/testing.md).

## 16. Зупинка додатку

```powershell
docker compose stop
```

Повторний запуск:

```powershell
docker compose up -d
```

Дані PostgreSQL зберігаються у Docker volume
postgres_data.

## 17. Обмеження проєкту

GameHub є локальним навчальним додатком.

Оплата замовлень моделюється програмно.
Реальні фінансові операції не здійснюються.

Повноцінна автентифікація та авторизація
не реалізовані.

API не призначений для публічного розгортання
без додаткових механізмів безпеки.

### Додаткова документація

- [Архітектура додатку](docs/architecture.md).
- [Відповідність вимогам](docs/requirements.md).

## Важливі зауваження

Seed-файл призначений для заповнення порожньої
бази даних демонстраційними записами.

Інтеграційні тести необхідно запускати
в окремій базі gamehub_test.

Команда docker compose down -v видаляє
постійне сховище PostgreSQL.

## 18. Статус проєкту

Програмну частину реалізовано та протестовано.

Проєкт містить нормалізовану базу даних,
транзакційну бізнес-логіку, REST API,
аналітичні SQL-запити, автоматизовані тести
та інтерактивну документацію Swagger UI.