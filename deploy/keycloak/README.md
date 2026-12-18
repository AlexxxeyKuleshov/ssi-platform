# Вход в SSI Platform

Локальный стенд использует Keycloak в режиме разработки. Сгенерируйте приватный импорт командой `python setup.py` из этой папки. В .local/accounts.json находятся пароли трёх учебных учётных записей. Каталог .local исключён из Git. Каждый аккаунт при первом входе регистрирует собственный TOTP в приложении-аутентификаторе. Имена ролей в демонстрационной консоли не дают прав администратора Keycloak.

Обычный запуск — `docker compose up -d` и PUBLIC_KEYCLOAK_URL=http://localhost:8080. На Linux без сетевого моста Docker используйте `docker --context default compose -f compose.yaml -f compose.local.yaml up -d` и PUBLIC_KEYCLOAK_URL=http://127.0.0.1:18080. Этот вариант слушает только loopback хоста. База Keycloak сохраняется в томе data. Повторный запуск пропускает уже существующий realm.

В frontend задайте PUBLIC_KEYCLOAK_URL и PUBLIC_TEST_ACCOUNTS=true в .env.local, затем выполните `npm run dev`. Открывайте именно http://localhost:4321/. Без URL доступен только локальный демонстрационный режим без проверки личности. При заданном URL кнопки аккаунтов лишь подставляют логин. После аутентификации требуется действующая сессия Keycloak.

## Google и GitHub

Зарегистрируйте отдельные OAuth-приложения. Для каждого укажите redirect URI соответствующего провайдера из Keycloak. Для локального варианта с портом 18080 это

- http://127.0.0.1:18080/realms/ssi/broker/google/endpoint
- http://127.0.0.1:18080/realms/ssi/broker/github/endpoint

Перед первым импортом setup.py принимает пары GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID и GITHUB_CLIENT_SECRET из переменных окружения. Для существующего realm подключите провайдеры в консоли Keycloak, задайте alias google и github, Post login flow — ssi-otp (обязательная форма OTP). Включайте только настроенные провайдеры через PUBLIC_IDPS=google,github в сборке frontend. Секреты остаются на сервере идентификации.

## Публикация

Для Vercel нужен отдельный HTTPS-сервер Keycloak с realm ssi, публичным клиентом ssi-web и PKCE S256. В Valid redirect URIs и Valid post logout redirect URIs задайте https://ssi-platform-vert.vercel.app/ и в Web origins — https://ssi-platform-vert.vercel.app. Для двух OAuth-приложений замените локальный адрес в callback на HTTPS-адрес этого сервера. Не публикуйте локальных пользователей, локальный импорт или start-dev. Задайте PUBLIC_KEYCLOAK_URL и PUBLIC_IDPS на Vercel перед пересборкой. Не включайте PUBLIC_TEST_ACCOUNTS в публичном окружении. Для пользователей с паролем настройте обязательный OTP в Browser flow.

Профили и ресурсы демо находятся в браузере. До подключения серверного API это не контроль доступа к облачным ресурсам. При подключении API потребуется отдельно проверять токен, владельца ресурса, роль и окружение на сервере.

## Регистрация

Для нового realm включена самостоятельная регистрация с обязательной настройкой TOTP. Для проверки рядом с прежним стендом выполните `SSI_PORT=18081 docker --context default compose -p ssi-signup -f compose.yaml -f compose.local.yaml up -d` после генерации импорта. Используйте `PUBLIC_KEYCLOAK_URL=http://127.0.0.1:18081`. У стендов разные тома и привязки TOTP. В уже импортированном realm включите User registration и действие Configure OTP по умолчанию для новых пользователей через административную консоль.

## Локальный вход без обязательной 2FA

В каталоге keycloak выполните `SSI_PASSWORD_SANDBOX=1 python3 setup.py` и `docker --context desktop-linux compose -f compose.password.yaml up -d`. В frontend/.env.local задайте PUBLIC_KEYCLOAK_URL=http://127.0.0.1:18082 и PUBLIC_TEST_ACCOUNTS=true. Перезапустите фронтенд или пересоберите статический сайт. Этот стенд имеет собственную базу, без внешних провайдеров. Чтобы вернуться к стенду с 2FA, смените порт на 18081 для ssi-signup и пересоберите фронтенд.
