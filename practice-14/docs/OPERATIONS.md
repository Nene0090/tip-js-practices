# Эксплуатационная памятка

## Запуск

Локально:

```bash
cp .env.example .env
npm ci
npm run db:prepare
npm start
```

## Через Docker:

cp .env.example .env
docker compose up --build -d

## Проверка состояния

Liveness: GET /health/live — 200 без обращения к БД.

Readiness: GET /health/ready — 200 при доступной БД, 503 при отказе.

curl -i http://127.0.0.1:5505/health/live
curl -i http://127.0.0.1:5505/health/ready
npm run smoke

## Остановка

Локально: Ctrl+C (SIGINT), либо SIGTERM.

Docker: docker compose down (данные в volume сохраняются).

## Резервирование и восстановление

Учебная база PostgreSQL:
docker compose exec db pg_dump -U tip_app tip_tasks > backup.sql
docker compose exec -T db psql -U tip_app tip_tasks < backup.sql

## Диагностика

| Симптом                    | Проверка                                                                                  | Безопасное действие                                       |
| -------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| API не стартует            | `npm start`, лог `API не запущен`                                                         | Проверить `.env`, `DATABASE_URL` и доступность PostgreSQL |
| `/health/ready` отдаёт 503 | `curl -i http://127.0.0.1:5505/health/ready`                                              | Проверить процесс БД и `store.ping()`                     |
| Контейнер API не стартует  | `docker compose logs api`                                                                 | Проверить healthcheck БД и `depends_on`                   |
| Нет ответа `/health/live`  | `docker compose ps`                                                                       | Проверить порт и процесс API                              |
| `npm run smoke` падает     | `curl -i http://127.0.0.1:5505/health/live`, `curl -i http://127.0.0.1:5505/health/ready` | Убедиться, что API запущен и `SMOKE_BASE_URL` верный      |

## Известные ограничения

Публикация в облаке, TLS, Kubernetes, мониторинг и регистрация пользователей не входят в объём.

ENABLE_DEBUG_RESET запрещён в production.

Секреты хранятся только в локальном .env и не коммитятся.

## 13. `docs/DEMO.md`

```markdown
# Сценарий итоговой демонстрации

## Паспорт

- Коммит: `HEAD` после релизного коммита
- Тег: `v1.0.0`
- Версия: `1.0.0`
- Время полного запуска: около 10 минут

## План показа

| Время | Действие                                            | Проверяемое свойство      | Ожидаемый результат                  |
| ----- | --------------------------------------------------- | ------------------------- | ------------------------------------ |
| 0:00  | `git status --short`, `git describe --tags`         | Чистое дерево и тег       | Пустой вывод, `v1.0.0`               |
| 1:00  | `docker compose up --build -d`, `docker compose ps` | Воспроизводимый запуск    | `db` и `api` запущены, healthcheck   |
| 2:00  | `npm run smoke`                                     | Liveness/readiness/чтение | Smoke проходит                       |
| 3:00  | Создать, прочитать, изменить, удалить задачу        | CRUD через API            | 201, 200, 204                        |
| 5:00  | Отправить неверный запрос                           | Безопасная ошибка         | 400 без деталей драйвера             |
| 6:00  | `docker compose restart api`, повторное чтение      | Постоянство данных        | Запись сохраняется                   |
| 7:00  | `docker compose logs api`                           | JSON-логи и request id    | Видны поля `requestId`, `durationMs` |
| 8:00  | `npm run quality`, зелёный CI                       | Quality gate              | 56 pass, 0 todo/skip                 |
| 9:00  | Тест варианта и ограничения                         | Индивидуальный сценарий   | Тест проходит                        |

## Запасной сценарий

Заранее подготовленные команды и доказательства на случай недоступности сети или долгой сборки:

- ссылка на зелёный CI run;
- сохранённый вывод `npm test` (56 pass, 0 fail, 0 todo, 0 skip);
- команды повторного запуска: `npm ci`, `npm run quality`, `docker compose up --build -d`, `npm run smoke`.
```
