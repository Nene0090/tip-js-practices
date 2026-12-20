# История изменений

## 1.0.0

### Добавлено

- Отдельные liveness и readiness endpoints (`/health/live`, `/health/ready`).
- Структурированные JSON-логи с request id и скрытием чувствительных полей.
- Ограниченное по времени корректное завершение по SIGINT и SIGTERM.
- Production-образ API и Docker Compose для API и PostgreSQL.
- Smoke-проверка работающего экземпляра.
- GitHub Actions workflow с quality gate, DB-тестом и сборкой образа.
- Эксплуатационная памятка и сценарий демонстрации.

### Изменено

- `readConfig` расширен: `API_HOST`, `NODE_ENV`, `LOG_LEVEL`, `RELEASE_VERSION`.
- `createApp` принимает `logger` и `releaseVersion`.

### Исправлено

- `ENABLE_DEBUG_RESET=true` запрещён при `NODE_ENV=production`.
