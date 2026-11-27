# ER-діаграма GameHub

```mermaid
---
config:
  layout: elk
---
erDiagram
    direction LR
    USERS ||--o{ ORDERS : places
    USERS ||--o{ LIBRARY_ENTRIES : owns
    DEVELOPERS ||--o{ GAMES : develops
    GAMES ||--o{ GAME_GENRES : has
    GENRES ||--o{ GAME_GENRES : includes
    ORDERS ||--|{ ORDER_ITEMS : contains
    GAMES ||--o{ ORDER_ITEMS : purchased
    ORDERS ||--o| PAYMENTS : receives
    GAMES ||--o{ LIBRARY_ENTRIES : belongs
    LIBRARY_ENTRIES ||--o| REVIEWS : allows


    USERS {
        integer id PK
        varchar username UK
        varchar email UK
        timestamptz created_at
        timestamptz deleted_at
    }

    DEVELOPERS {
        integer id PK
        varchar name UK
        varchar country
        timestamptz created_at
    }

    GAMES {
        integer id PK
        integer developer_id FK
        varchar title
        text description
        numeric price
        date release_date
        boolean is_active
        timestamptz created_at
    }

    GENRES {
        integer id PK
        varchar name UK
    }

    GAME_GENRES {
        integer game_id PK, FK
        integer genre_id PK, FK
    }

    ORDERS {
        integer id PK
        integer user_id FK
        varchar status
        timestamptz created_at
    }

    ORDER_ITEMS {
        integer order_id PK, FK
        integer game_id PK, FK
        numeric unit_price
    }

    PAYMENTS {
        integer id PK
        integer order_id FK, UK
        numeric amount
        timestamptz paid_at
    }

    LIBRARY_ENTRIES {
        integer user_id PK, FK
        integer game_id PK, FK
        timestamptz acquired_at
    }

    REVIEWS {
        integer user_id PK, FK
        integer game_id PK, FK
        integer rating
        text comment
        timestamptz created_at
    }
```

## Умовні позначення

- PK — Primary Key (первинний ключ).
- FK — Foreign Key (зовнішній ключ).
- UK — Unique Key (унікальний ключ).
- || — рівно один.
- o{ — нуль або багато.
- |{ — один або багато.
- o| — нуль або один.

Детальний опис таблиць, обмежень та бізнес-правил
наведено у файлі [schema.md](schema.md).