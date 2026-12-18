# SSI Local API

Локальный прототип на Rust, Axum и MongoDB. Слушает 127.0.0.1:8088.
Один токен даёт полный доступ ко всем шести коллекциям стенда. Не публикуйте
этот сервер и не передавайте токен фронтенду. Интеграции с Keycloak пока нет.

## Запуск из корня проекта в Bash

Нужны Rust stable с Cargo, npm, OpenSSL и запущенный Docker.

```bash
bash database/setup.sh up -d --wait mongo
# Необязательно. Добавляет только отсутствующие демонстрационные записи
bash database/setup.sh exec -T mongo mongosh --quiet ssi --eval "$(cat database/mongodb/seed.js)"
cd backend/api
if [[ -x target/cargo/bin/cargo ]]; then
  export CARGO_HOME="$PWD/target/cargo" RUSTUP_HOME="$PWD/target/rustup"
  export PATH="$CARGO_HOME/bin:$PATH"
fi
npm install --prefix target/ui --no-audit --ignore-scripts --no-fund swagger-ui-dist@5.36.0
cargo build --locked
bash run.sh
```

Если пользовательская служба ssi-api уже работает, после сборки выполните
`systemctl --user restart ssi-api` вместо повторного запуска на том же порту.
Служба временная, после перезагрузки её можно создать из backend/api командой
`systemd-run --user --unit=ssi-api --working-directory="$PWD" /usr/bin/bash run.sh`.

[Swagger UI](http://127.0.0.1:8088/docs) и [OpenAPI](http://127.0.0.1:8088/openapi.json).
Нажмите Authorize и вставьте только значение SSI_API_TOKEN из backend/api/.env.
Проверить API можно командой `python3 backend/api/check.py` из корня проекта.
Скрипт создаёт и удаляет собственные временные документы.

## Контракт

Префикс /api/v1. GET /health проверяет процесс. GET /ready возвращает
статусы MongoDB и необязательного MinIO. При отказе MongoDB возвращает 503.
Для остальных запросов требуется заголовок Authorization с Bearer-токеном.

| Метод | Путь | Результат |
| --- | --- | --- |
| GET | /{collection}?offset=0&limit=50 | Массив, до 100 документов на страницу |
| GET | /{collection}/{id} | Документ по ObjectId |
| POST | /{collection} | Создание, 201 |
| PUT | /{collection}/{id} | Полная замена, 200 |
| PATCH | /{collection}/{id} | Замена переданных полей верхнего уровня, 200 |
| DELETE | /{collection}/{id} | Удаление, 204 |

Коллекции — providers, environments, templates, resources, workflow_tasks,
drift_snapshots. Для POST и PUT передавайте все обязательные поля без _id.
Идентификаторы ссылок передаются как 24 шестнадцатеричные цифры, даты в RFC 3339.
Пример тела POST /api/v1/templates:

```json
{"name":"PostgreSQL Dev","service":"PostgreSQL","version":"demo-2","ansible_playbook_ref":"infra/ansible/roles/postgresql","description":"Тестовый шаблон"}
```

При конфликте ссылок или уникальных ключей возвращается 409.
Сначала удалите зависимые документы. Проверки ссылок сериализованы только внутри
одного процесса. Прямые записи в MongoDB обходят эти проверки.
API меняет документы, облачные операции не запускает. Адреса провайдеров
в демоданных используют зарезервированный домен .invalid. При изменении схемы
MongoDB обновите schema.json, из которого строятся правила преобразования и OpenAPI.
