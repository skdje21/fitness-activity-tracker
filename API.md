# Fitness Activity Tracker — REST API (ПЗ2)

**Автор:** Р. А. Рудковский, гр. 320601, вариант 6.
**Базовый URL:** `http://localhost:3000/api/v1`
**Формат:** JSON (`Content-Type: application/json`).
**Swagger UI:** `http://localhost:3000/api/v1/docs`
**OpenAPI JSON:** `http://localhost:3000/api/v1/openapi.json`

## Ресурсы

| Ресурс       | URL                     | Описание                      |
|--------------|-------------------------|-------------------------------|
| Users        | `/api/v1/users`         | Пользователи                  |
| Activities   | `/api/v1/activities`    | Активности (тренировки)       |
| Goals        | `/api/v1/goals`         | Цели пользователя             |

## Коды статусов

| Код | Когда возвращается                               |
|-----|--------------------------------------------------|
| 200 | Успех (GET, PUT, PATCH)                          |
| 201 | Ресурс создан (POST)                             |
| 204 | Удаление успешно (DELETE)                        |
| 400 | Ошибка валидации входных данных (в т.ч. некорректный id, битый JSON, переполнение) |
| 404 | Ресурс не найден                                 |
| 409 | Конфликт: нарушена целостность (дубликат уникального поля, удаление ресурса со связями) |
| 500 | Внутренняя ошибка сервера                        |

## Формат ошибок

```json
{
    "error": {
        "code": "VALIDATION_ERROR",
        "message": "Ошибки валидации",
        "details": { "email": "Некорректный email" }
    }
}
```

Коды: `VALIDATION_ERROR` (400), `BAD_REQUEST` (400), `NOT_FOUND` (404), `UNAUTHORIZED` (401), `CONFLICT` (409), `INTERNAL_ERROR` (500).

**Обработка краевых случаев** (ошибки клиента не приводят к 500):
- некорректный id в URL (`/users/abc`) → **400** `VALIDATION_ERROR`;
- слишком большое/битый JSON в теле → **400** `BAD_REQUEST`;
- число вне допустимого диапазона (переполнение) → **400** `VALIDATION_ERROR`;
- дубликат уникального поля (email) → **409** `CONFLICT`;
- удаление пользователя со связанными активностями/целями → **409** `CONFLICT` (см. ниже каскад).

---

## Таблица эндпоинтов

| Метод  | URL                                        | Описание                                      | Статусы        |
|--------|--------------------------------------------|-----------------------------------------------|----------------|
| GET    | `/users`                                   | Список пользователей (`q`, `sort`, `page`, `limit`) | 200           |
| GET    | `/users/:id`                               | Один пользователь                              | 200, 404       |
| POST   | `/users`                                   | Создать пользователя                           | 201, 400       |
| PUT    | `/users/:id`                               | Полное обновление                              | 200, 400, 404  |
| PATCH  | `/users/:id`                               | Частичное обновление                           | 200, 400, 404  |
| DELETE | `/users/:id`                               | Удалить пользователя (`?cascade=true` — вместе со связями) | 204, 404, 409 |
| GET    | `/users/:userId/activities`                | Активности пользователя (вложенный ресурс)    | 200, 404       |
| GET    | `/users/:userId/summary`                   | Сводная статистика пользователя                | 200, 404       |
| GET    | `/activities`                              | Список (`userId`, `type`, `dateFrom`, `dateTo`, `sort`, `page`, `limit`) | 200 |
| GET    | `/activities/:id`                          | Одна активность                                | 200, 404       |
| POST   | `/activities`                              | Создать активность                             | 201, 400       |
| PUT    | `/activities/:id`                          | Полное обновление                              | 200, 400, 404  |
| PATCH  | `/activities/:id`                          | Частичное обновление                           | 200, 400, 404  |
| DELETE | `/activities/:id`                          | Удалить активность                             | 204, 404       |
| GET    | `/goals`                                   | Список целей (`userId`, `metric`, `period`)   | 200            |
| GET    | `/goals/:id`                               | Одна цель                                      | 200, 404       |
| POST   | `/goals`                                   | Создать цель                                   | 201, 400       |
| PUT    | `/goals/:id`                               | Полное обновление                              | 200, 400, 404  |
| PATCH  | `/goals/:id`                               | Частичное обновление                           | 200, 400, 404  |
| DELETE | `/goals/:id`                               | Удалить цель                                   | 204, 404       |

---

## 1. Users

### 1.1 GET `/users` — список

**Параметры запроса:**
- `q` — поиск по имени/email (подстрока);
- `sort` — поле сортировки, минус для DESC (`-createdAt`, `name`);
- `page` — номер страницы (по умолчанию 1);
- `limit` — размер страницы (1..100, по умолчанию 20).

**Пример запроса:**
```
GET /api/v1/users?q=иван&sort=-createdAt&page=1&limit=10
```

**Пример ответа (200):**
```json
{
    "data": [
        { "id": 2, "name": "Иван Петров", "email": "ivanov@bsuir.by",
          "createdAt": "2026-09-02T11:30:00.000Z" }
    ],
    "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

### 1.2 GET `/users/:id`

```
GET /api/v1/users/1
```

**200:**
```json
{ "data": { "id": 1, "name": "Р. А. Рудковский", "email": "rudkovski@bsuir.by",
            "createdAt": "2026-09-01T10:00:00.000Z" } }
```

**404:**
```json
{ "error": { "code": "NOT_FOUND", "message": "Пользователь не найден" } }
```

### 1.3 POST `/users`

**Тело:**
```json
{ "name": "Иван Петров", "email": "ivanov@bsuir.by" }
```

**201:** `Location: /api/v1/users/3` + тело созданного ресурса.

**400 (ошибка валидации):**
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Ошибки валидации",
             "details": { "email": "Некорректный email" } } }
```

### 1.4 PUT `/users/:id` — полное обновление

Требует **все** обязательные поля (`name`, `email`). Поля `id` и `createdAt` сохраняются.

### 1.5 PATCH `/users/:id` — частичное обновление

Любое подмножество полей:
```json
{ "name": "Новое имя" }
```

### 1.6 DELETE `/users/:id`

**204 No Content** при успехе; **404** если не найден.

**Ссылочная целостность:** если у пользователя есть связанные активности или цели,
удаление **блокируется** (ответ **409 Conflict**), чтобы не осиротить записи:
```json
{ "error": { "code": "CONFLICT",
  "message": "Нельзя удалить пользователя: есть связанные записи. Добавьте ?cascade=true...",
  "details": { "activities": 2, "goals": 1 } } }
```
Чтобы удалить пользователя **вместе** со связанными записями — `DELETE /users/:id?cascade=true` → **204**.

### 1.7 GET `/users/:userId/activities` — вложенный ресурс

Все активности конкретного пользователя:
```json
{ "data": [ { "id": 1, "userId": 1, "date": "2026-10-20", "type": "walking",
              "steps": 8200, "calories": 420, "durationMin": 60,
              "createdAt": "2026-10-20T18:00:00.000Z" } ],
  "meta": { "total": 1 } }
```

### 1.8 GET `/users/:userId/summary` — сводка

```json
{ "data": { "userId": 1, "totalActivities": 2, "totalSteps": 18700,
            "totalCalories": 1070, "totalDurationMin": 105 } }
```

---

## 2. Activities

### 2.1 GET `/activities` — список с фильтрацией

**Параметры:**
- `userId` — только активности пользователя;
- `type` — `walking | running | nordic_walking | stair_climbing | other`;
- `dateFrom`, `dateTo` — диапазон дат (`YYYY-MM-DD`);
- `sort`, `page`, `limit`.

**Пример:**
```
GET /api/v1/activities?userId=1&type=running&dateFrom=2026-10-01&dateTo=2026-10-31&sort=-date
```

### 2.2 POST `/activities`

**Тело:**
```json
{ "userId": 1, "date": "2026-10-22", "type": "walking",
  "steps": 8200, "calories": 420, "durationMin": 60 }
```

**201** + `Location: /api/v1/activities/4`.

**Поля:**

| Поле          | Тип     | Ограничения                                                 |
|---------------|---------|-------------------------------------------------------------|
| `userId`      | int     | > 0, пользователь должен существовать                        |
| `date`        | string  | формат `YYYY-MM-DD`                                          |
| `type`        | enum    | `walking` / `running` / `nordic_walking` / `stair_climbing` / `other`     |
| `steps`       | int     | 0 .. 1 000 000                                              |
| `calories`    | number  | 0 .. 100 000                                                |
| `durationMin` | int     | 0 .. 10 000                                                 |

### 2.3 PUT / PATCH / DELETE — аналогично Users.

---

## 3. Goals

### 3.1 GET `/goals`

**Параметры:** `userId`, `metric` (`steps | calories | duration`), `period` (`day | week | month`), `sort`, `page`, `limit`.

### 3.2 POST `/goals`

**Тело:**
```json
{ "userId": 1, "metric": "steps", "target": 10000,
  "period": "day", "startDate": "2026-11-01", "endDate": "2026-11-30" }
```

**Валидация:** `startDate ≤ endDate`, `target > 0`, пользователь существует.

### 3.3 PUT / PATCH / DELETE — аналогично Users.

---

## Запуск и тестирование

**Запуск сервера:**
```bash
npm run dev
# или
npm start
```

**Swagger UI:** http://localhost:3000/api/v1/docs

**Пример теста cURL:**
```bash
curl -X POST http://localhost:3000/api/v1/users \
     -H "Content-Type: application/json" \
     -d '{"name":"Тест","email":"test@bsuir.by"}'
```

**Postman:** импортируй `openapi.json` в коллекцию (`Import > Link > http://localhost:3000/api/v1/openapi.json`) — все эндпоинты появятся автоматически.
