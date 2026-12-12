# Архітектура GameHub

## 1. Загальна архітектура

GameHub є клієнт-серверним додатком,
побудованим на основі REST API.

Клієнт взаємодіє із сервером за допомогою
HTTP-запитів.

Сервер обробляє запити, виконує бізнес-логіку
та здійснює взаємодію з PostgreSQL.

Для інтерактивної демонстрації використовується
Swagger UI.

## 2. Діаграма архітектури

```mermaid
---
config:
  flowchart:
    curve: linear
---
flowchart TD
    A["Client / Swagger UI"]
    B["Express REST API"]
    C["Routes"]
    D["Controllers"]
    E["Services"]
    F["Repositories"]
    G["Knex.js"]
    H[("PostgreSQL")]
    V["Validators"]
    X["Error Handler"]

    A <-->|HTTP / JSON| B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G <--> H

    D --> V
    D -.->|Errors| X
```

Контролери викликають валідатори для перевірки
вхідних даних та передають коректні дані сервісам.

Помилки валідаторів, контролерів і сервісів
обробляються централізовано через Error Handler.

## 3. Шари додатку

### 3.1. Routes

Папка: src/routes.

Визначає HTTP-маршрути та пов'язує їх
з відповідними контролерами.

### 3.2. Controllers

Папка: src/controllers.

Отримує параметри HTTP-запиту, викликає
валідацію та відповідний сервіс.

Формує HTTP-відповідь у форматі JSON.

### 3.3. Validators

Папка: src/validators.

Перевіряє коректність вхідних даних:

- ідентифікатори сутностей;
- список ігор у замовленні;
- параметри фільтрації;
- параметри пагінації;
- допустимі статуси;
- параметри аналітичних запитів.

### 3.4. Services

Папка: src/services.

Містить бізнес-логіку додатку.

Відповідає за перевірку бізнес-правил,
транзакції, конкурентні операції
та взаємодію з репозиторіями.

### 3.5. Repositories

Папка: src/repositories.

Забезпечує доступ до бази даних.

Містить SQL-запити, реалізовані через
Knex Query Builder та параметризований raw SQL.

### 3.6. Configuration

Папка: src/config.

Містить налаштування підключення до PostgreSQL
та специфікацію OpenAPI.

### 3.7. Error Handling

Папки: src/errors та src/middleware.

Забезпечує централізовану обробку помилок
і формування відповідних HTTP-статусів.

## 4. Контейнеризація

Для запуску додатку використовується Docker Compose.

Система складається з двох контейнерів:

- app — Node.js та Express;
- db — PostgreSQL.

```mermaid
---
config:
  flowchart:
    curve: linear
---
flowchart TD
    A["Browser / Swagger UI"]
    B["pgAdmin 4"]

    subgraph Docker["Docker Compose"]
        C["app - Node.js / Express"]
        D[("db - PostgreSQL 17")]
        E[("postgres_data")]

        C -->|5432| D
        D --- E
    end

    A -->|localhost:3000| C
    B -->|localhost:5433| D
```

Контейнери взаємодіють через внутрішню
мережу Docker Compose.

Для збереження даних використовується
постійне сховище postgres_data.

## 5. Транзакційні операції

Транзакції використовуються під час:

- створення замовлення;
- оплати замовлення;
- скасування замовлення;
- деактивації користувача;
- видалення відгуку.

При успішному виконанні транзакції
здійснюється COMMIT.

При виникненні помилки здійснюється ROLLBACK.

## 6. Сценарій оплати замовлення

```mermaid
sequenceDiagram
    actor Client
    participant API
    participant Service
    participant DB as PostgreSQL

    Client->>API: POST /api/orders/id/pay
    API->>Service: payOrder(id)
    Service->>DB: BEGIN
    Service->>DB: SELECT order
    Service->>DB: SELECT user FOR UPDATE
    Service->>DB: SELECT order FOR UPDATE

    alt Valid pending order and active user
        Service->>DB: Check order items and library

        alt Games are not owned
            Service->>DB: Calculate total
            Service->>DB: INSERT payment
            Service->>DB: INSERT library entries
            Service->>DB: UPDATE order status
            Service->>DB: COMMIT
            Service-->>API: Paid order
            API-->>Client: HTTP 200
        else Games already owned
            Service->>DB: ROLLBACK
            Service-->>API: Conflict
            API-->>Client: HTTP 409
        end
    else Invalid order or user state
        Service->>DB: ROLLBACK
        Service-->>API: Error
        API-->>Client: HTTP 404 / 409
    end
```

Діаграма спрощено демонструє основний сценарій
оплати та відхилення некоректної операції.

У разі помилки на будь-якому етапі транзакції
внесені зміни скасовуються.

## 7. Забезпечення цілісності

Цілісність даних забезпечується на двох рівнях:

1. Рівень додатку:
   - валідація параметрів;
   - перевірка бізнес-правил;
   - транзакції;
   - песимістичне блокування.

2. Рівень PostgreSQL:
   - первинні та зовнішні ключі;
   - UNIQUE;
   - NOT NULL;
   - CHECK;
   - правила CASCADE та RESTRICT.

## 8. Безпека

SQL-запити виконуються за допомогою
Knex Query Builder або параметризованого raw SQL.

Це дозволяє запобігати SQL-ін'єкціям
через параметри запитів.

Конфіденційні налаштування зберігаються
у файлі .env, який виключено з Git.

API призначений для локальної навчальної роботи.

Автентифікація, авторизація та реальна
платіжна інтеграція не реалізовані.

## 9. Тестування

Модульні тести розташовані у tests/unit.

Інтеграційні тести розташовані
у tests/integration.

Для тестування операцій з PostgreSQL
використовується окрема база gamehub_test.

Детальні результати наведено
у файлі [testing.md](testing.md).

## 10. Висновок

Багатошарова архітектура забезпечує розподіл
відповідальності між компонентами додатку.

Використання PostgreSQL, Knex.js, транзакцій
та обмежень цілісності дозволяє реалізувати
узгоджену роботу з реляційною базою даних.