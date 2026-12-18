# Локальная база SSI

Запускайте команды из корня репозитория в Bash на Linux с Docker Compose и OpenSSL.
Скрипт использует контекст Docker Desktop `desktop-linux`. Сервисы слушают только опубликованные на loopback порты
хоста. Порты должны быть свободны.

```bash
bash database/setup.sh up -d --wait mongo
bash database/setup.sh ps
bash database/setup.sh exec -T mongo mongosh --quiet ssi --eval "$(cat database/mongodb/check.js)"
```

Эти же действия доступны в VS Code через «Терминал → Запустить задачу» по префиксу SSI.
Проверка создаёт временные записи в шести коллекциях, проверяет смену состояния,
отказ при недопустимом статусе и повторном workflow_id и убирает свои документы.

## Подключение

Выполните `bash database/setup.sh exec mongo mongosh ssi`, затем в mongosh:

```js
db.auth("ssi_app", process.env.SSI_APP_PASSWORD)
db.getCollectionNames()
db.resources.getIndexes()
```

Для MongoDB Compass укажите адрес 127.0.0.1, порт 27017, базу аутентификации ssi,
пользователя ssi_app и пароль SSI_APP_PASSWORD из database/.env.local.
Файл создаётся при первом запуске с доступом только владельцу и исключён из Git.
Сохраните его при перезапусках. Изменение файла не меняет пароль в существующей базе.
Пользователь приложения имеет роль readWrite в ssi. Учётная запись ssi_admin
предназначена для администрирования.

## Модель данных

- providers и environments задают список провайдеров и ограничения среды.
- templates хранит версии шаблонов. Пара имени и версии уникальна.
- resources хранит заявку, владельца, заданные и наблюдаемые параметры.
- workflow_tasks описывает операции и историю шагов.
- drift_snapshots сохраняет расхождения и признак отправки уведомления.

Начальная схема в mongodb/init применяется только к пустому тому.
Изменения существующей схемы следует оформлять в mongodb/migrations.
Проверка существования ссылок, прав доступа и разрешённых переходов между
состояниями остаётся задачей будущего API. База не заполняется фиктивными облаками.

## Остановка

`bash database/setup.sh --profile storage down` останавливает сервисы с сохранением
именованных томов. Опция -v удаляет тома вместе с данными.

## Объектное хранилище MinIO

Дополнительный профиль storage предназначен для файлов и артефактов. Данные
MongoDB и объекты MinIO хранятся в разных томах. Автоматического резервного
копирования или передачи файлов между ними нет.

```bash
bash deploy/minio/build.sh
bash database/setup.sh --profile storage up -d
bash deploy/minio/check.sh
```

Первая команда собирает локальный образ из релиза MinIO. Нужны Go, Python 3 и Docker.
Адрес S3 API — http://127.0.0.1:9000, консоли — http://127.0.0.1:9001.
Для локальной консоли используются ssi_storage и SSI_STORAGE_PASSWORD из database/.env.local.
