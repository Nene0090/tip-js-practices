# Практическая работа № 14

## Автор и вариант

- Имя: Шаталова Мария
- Группа: эФБО-06-25
- Вариант: 6

## Окружение

- Node.js: v26.13.0
- npm: 11.20.0
- PostgreSQL: 18.x
- Docker: установлен
- API: http://127.0.0.1:5505/api
- Health: http://127.0.0.1:5505/health/live и /health/ready

## 1. Назначение и фактический результат

Цель работы — подготовить версию приложения, которую другой человек может получить из репозитория, проверить, запустить и диагностировать по документации без устных исправлений автора.

Полученный результат: завершены 14 релизных TODO, все 55 локальных тестов проходят (41 базовый + 14 релизных), добавлен тест варианта 6. Реализованы отдельные liveness и readiness endpoints, структурированные JSON-логи с request id и скрытием чувствительных полей, корректное завершение по SIGINT и SIGTERM с таймаутом. Настроены Docker Compose (API + PostgreSQL), smoke-проверка, GitHub Actions с quality gate, DB-тестом и сборкой образа. Заполнены README, CHANGELOG, OPERATIONS и DEMO. Создан релизный коммит и аннотированный тег v1.0.0.

## 2. Архитектура

Путь данных: React-клиент → HTTP API → PostgreSQL-хранилище → пул pg → PostgreSQL.

Слои:
- `src/routes.js`, `src/write-routes.js` — HTTP-маршруты.
- `src/task-validation.js` — предметная валидация.
- `src/query-builders.js` — сборка SQL.
- `src/store.js` — выполнение запросов.
- `src/db.js` — один пул `Pool` на процесс.
- `src/config.js` — проверка переменных окружения.
- `src/health.js` — liveness/readiness.
- `src/logger.js` — JSON-логи и request id.
- `src/lifecycle.js` — корректное завершение.

## 3. Конфигурация

Переменные (значения секретов в отчёт не включены):

| Переменная | Поле | По умолчанию | Ограничение |
|---|---|---|---|
| API_HOST | host | 127.0.0.1 | непустая строка без пробелов, ≤ 255 |
| API_PORT | port | 5505 | целое 1024–65535 |
| DATABASE_URL | connectionString | — | обязательная непустая строка |
| ENABLE_DEBUG_RESET | enableDebugReset | false | только true/false; запрещён в production |
| NODE_ENV | environment | development | development, test, production |
| LOG_LEVEL | logLevel | info | debug, info, warn, error |
| RELEASE_VERSION | releaseVersion | 0.0.0-local | 1–64 символа: буквы, цифры, ., _, - |

## 4. Health endpoints

- `GET /health/live` — 200 `{ "status": "ok" }` без обращения к PostgreSQL.
- `GET /health/ready` — 200 `{ "status": "ready", "version": "1.0.0" }` при доступной БД; 503 `{ "status": "not_ready", "version": "1.0.0" }` при отказе БД. В ответ не попадают SQLSTATE, адрес, пользователь, пароль, stack trace.

## 5. Логи и request id

- Формат: одна JSON-запись на строку.
- Уровни: debug < info < warn < error.
- Поля: timestamp, level, event, requestId, method, path, status, durationMs.
- В `path` не сохраняется query string.
- Ключи `password`, `authorization`, `cookie`, `connectionString` маскируются как `[REDACTED]` (включая вложенные объекты).
- `X-Request-Id` создаётся сервером и возвращается клиенту.

## 6. Корректное завершение

`createShutdown({ server, pool, logger, timeoutMs })`:
1. Повторный вызов возвращает тот же promise.
2. Сервер прекращает принимать новые подключения.
3. Существующие HTTP-запросы завершаются.
4. `pool.end()`.
5. Итоговое событие в лог.
6. Вся операция ограничена `timeoutMs` (по умолчанию 10 с).

Точка входа `src/server.js` назначает `process.exitCode` по результату.

## 7. Docker и Compose

- Двухэтапный Dockerfile: зависимости через `npm ci --omit=dev`, runtime-слой содержит только production-зависимости, `package.json` и `src`.
- Процесс выполняется от пользователя `node`.
- `.env`, тесты, документы и `.git` исключены.
- Healthcheck обращается к `/health/live`.
- `compose.yaml` описывает отдельные сервисы `db` и `api`, named volume для данных.
- `docker compose down` сохраняет volume; `docker compose down -v` удаляет данные осознанно.

## 8. Smoke-проверка

`npm run smoke` проверяет:
- liveness → 200, `status: ok`;
- readiness → 200, `status: ready`, строковая версия;
- чтение задач → 200, массив `data`.

## 9. CI

`.github/workflows/quality.yml`:
- push и pull_request;
- PostgreSQL service с healthcheck;
- Node.js 24;
- `npm ci`;
- `npm run release:check`;
- сборка production-образа.

## 10. Индивидуальный сценарий (вариант 6)

Дополнительное требование варианта 6 — добавить счётчик активных запросов и дождаться нуля при shutdown в пределах таймаута.

Фактический результат: счётчик активных запросов увеличивается при входе запроса и уменьшается при завершении ответа; `createShutdown` ожидает снижения до нуля в пределах `timeoutMs`, после чего закрывает сервер и pool. Тест варианта проходит.

## 11. Результаты проверок

- `npm test`: 55 pass, 0 fail, 0 todo, 0 skip (41 базовый + 14 релизных).
- `npm run quality`: зелёный (format:check → lint → check:markers → test:coverage).
- Покрытие: lines 88.33%, functions 90.91%, branches 85.31%.
- `npm run check:markers`: маркеры only/skip/todo не найдены.
- `npm run test:db`: pass 1, fail 0.
- `npm run release:files`: обязательные релизные файлы присутствуют и заполнены.
- `docker build --tag tip-pr14:1.0.0 .`: образ собран.
- `docker compose up --build -d`, `npm run smoke`: smoke проходит.
- `docker compose down`: остановка с сохранением volume.

## 12. Ограничения

- Публикация в облаке, TLS, Kubernetes, мониторинг и регистрация пользователей не входят в объём.
- `ENABLE_DEBUG_RESET=true` запрещён в production.
- Секреты хранятся только в локальном `.env` и не коммитятся.

## 13. Вывод

В ходе работы проект переведён в воспроизводимую релизную версию. Настроены конфигурация, health-проверки, JSON-логи с request id, корректное завершение, Docker Compose, smoke, GitHub Actions и релизные документы. Все 55 локальных тестов и DB-тест проходят. Созданы релизный коммит и аннотированный тег v1.0.0.