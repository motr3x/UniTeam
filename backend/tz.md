Промпт для реализации backend-части веб-приложения «UniTeam ЯГТУ»
Общая задача
Разработай backend-часть веб-приложения «UniTeam ЯГТУ» на Python с использованием FastAPI и SQLite. Приложение предназначено для поиска междисциплинарных команд и единомышленников внутри Ярославского государственного технического университета. Сервис позволяет студентам создавать проекты с требуемыми ролями/навыками, находить проекты для участия, откликаться на них, получать приглашения и вести простую коммуникацию.

Важно: проект делается «для галочки». Не нужно заморачиваться над масштабируемостью, сложной архитектурой, безопасностью (можно обойтись простой авторизацией без JWT refresh-токенов, без хеширования паролей или с минимальным хешированием). Главное — чтобы весь описанный функционал работал, API было полным и понятным для фронтенд-разработчика, а Swagger-документация автоматически генерировалась и содержала описание каждой ручки.

Технологический стек
Python 3.10+

FastAPI

SQLite (через SQLAlchemy или напрямую через sqlite3 — на твой выбор, но желательно SQLAlchemy для удобства)

Uvicorn для запуска

Pydantic для схем валидации

Встроенная документация FastAPI (Swagger UI на /docs, ReDoc на /redoc)

Структура базы данных (минимально достаточная)
Создай следующие таблицы:

1. users — пользователи (студенты)
id (integer, primary key, autoincrement)

email (string, unique, not null) — используется как логин

password (string, not null) — пароль (можно хранить в открытом виде или с простым хешем, не усложняй)

full_name (string, not null) — ФИО

group (string, nullable) — учебная группа

course (integer, nullable) — курс

direction (string, nullable) — направление подготовки

skills (text, nullable) — навыки через запятую (например, "Python, SQL, дизайн")

interests (text, nullable) — интересы через запятую

about (text, nullable) — о себе

created_at (datetime, default now)

2. projects — проекты
id (integer, primary key, autoincrement)

title (string, not null) — название проекта

description (text, not null) — описание

required_roles (text, not null) — требуемые роли/навыки через запятую (например, "Python-разработчик, Дизайнер")

status (string, default "recruiting") — статус: recruiting (набор), team_assembled (команда собрана), closed (закрыт)

creator_id (integer, foreign key -> users.id, not null)

created_at (datetime, default now)

updated_at (datetime, default now, onupdate now)

3. applications — заявки (отклики) на проекты
id (integer, primary key, autoincrement)

project_id (integer, foreign key -> projects.id, not null)

user_id (integer, foreign key -> users.id, not null)

message (text, nullable) — сопроводительное сообщение

status (string, default "pending") — статус: pending (ожидает), accepted (принята), rejected (отклонена)

created_at (datetime, default now)

4. invitations — приглашения в проект (от инициатора участнику)
id (integer, primary key, autoincrement)

project_id (integer, foreign key -> projects.id, not null)

from_user_id (integer, foreign key -> users.id, not null) — кто приглашает (инициатор)

to_user_id (integer, foreign key -> users.id, not null) — кого приглашают

message (text, nullable)

status (string, default "pending") — pending, accepted, rejected

created_at (datetime, default now)

5. messages — простой чат внутри проекта
id (integer, primary key, autoincrement)

project_id (integer, foreign key -> projects.id, not null)

user_id (integer, foreign key -> users.id, not null)

text (text, not null)

created_at (datetime, default now)

Функциональные требования к API
Реализуй следующие группы эндпоинтов. Все эндпоинты должны быть описаны в Swagger с указанием параметров, тела запроса, кодов ответа и краткого описания. Для авторизации используй простой токен (например, UUID), который возвращается при логине и передаётся в заголовке Authorization: Bearer <token>. Можно реализовать простую проверку токена через таблицу или in-memory хранилище (для простоты — in-memory словарь token -> user_id).

1. Аутентификация и пользователи
POST /auth/register — регистрация нового пользователя.

Тело: { "email": str, "password": str, "full_name": str, "group": str?, "course": int?, "direction": str?, "skills": str?, "interests": str?, "about": str? }

Ответ: { "id": int, "email": str, "full_name": str, ... } (без пароля)

Ошибки: 400 — email уже занят.

POST /auth/login — вход.

Тело: { "email": str, "password": str }

Ответ: { "access_token": str, "token_type": "bearer", "user_id": int }

Ошибки: 401 — неверные credentials.

GET /users/me — получить профиль текущего пользователя (по токену).

Ответ: полный профиль (без пароля).

PUT /users/me — обновить свой профиль.

Тело: любые поля профиля (кроме id, email, password).

Ответ: обновлённый профиль.

GET /users/{user_id} — получить публичный профиль пользователя по id.

Ответ: профиль (без email и пароля, или с email — на твоё усмотрение, но лучше скрыть).

2. Проекты
POST /projects — создать проект (только авторизованный).

Тело: { "title": str, "description": str, "required_roles": str }

Ответ: созданный проект с id, creator_id, status="recruiting", created_at.

Ошибки: 401 — не авторизован.

GET /projects — список проектов с фильтрацией и поиском.

Query-параметры (все опциональны):

search (str) — поиск по title и description (LIKE).

status (str) — фильтр по статусу (recruiting, team_assembled, closed).

skill (str) — фильтр по required_roles (LIKE).

creator_id (int) — проекты конкретного пользователя.

limit (int, default 20), offset (int, default 0) — пагинация.

Ответ: { "items": [Project], "total": int, "limit": int, "offset": int }

GET /projects/{project_id} — карточка проекта.

Ответ: проект + информация о создателе (имя, skills) + список участников (принятые заявки) + количество заявок.

Ошибки: 404.

PUT /projects/{project_id} — обновить проект (только создатель).

Тело: любые из title, description, required_roles, status.

Ответ: обновлённый проект.

Ошибки: 403 — не создатель; 404.

DELETE /projects/{project_id} — удалить проект (только создатель).

Ответ: 204.

Ошибки: 403, 404.

GET /projects/my — проекты текущего пользователя (где он создатель).

Ответ: список проектов.

3. Заявки (отклики)
POST /projects/{project_id}/applications — откликнуться на проект (только авторизованный, не создатель).

Тело: { "message": str? }

Ответ: созданная заявка со статусом pending.

Ошибки: 400 — уже откликался; 403 — создатель не может откликнуться на свой проект; 404 — проект не найден; 400 — проект не в статусе recruiting.

GET /projects/{project_id}/applications — список заявок на проект (только создатель проекта).

Ответ: список заявок с информацией о пользователях (имя, skills, message, status).

Ошибки: 403, 404.

GET /applications/my — мои отклики (заявки, которые я подал).

Ответ: список заявок с информацией о проекте.

PUT /applications/{application_id} — изменить статус заявки (только создатель проекта).

Тело: { "status": "accepted" | "rejected" }

При accepted — пользователь добавляется в команду (можно просто считать, что заявка accepted = участник). Если после принятия все требуемые роли закрыты (или создатель решает), он может вручную перевести проект в team_assembled через PUT /projects.

Ответ: обновлённая заявка.

Ошибки: 403, 404.

4. Приглашения
POST /projects/{project_id}/invitations — пригласить пользователя в проект (только создатель).

Тело: { "to_user_id": int, "message": str? }

Ответ: созданное приглашение со статусом pending.

Ошибки: 403 — не создатель; 404 — пользователь или проект не найден; 400 — уже приглашён.

GET /invitations/my — мои входящие приглашения (где я to_user_id).

Ответ: список приглашений с информацией о проекте и отправителе.

PUT /invitations/{invitation_id} — принять или отклонить приглашение (только получатель).

Тело: { "status": "accepted" | "rejected" }

При accepted — пользователь считается участником проекта (можно добавить запись в applications со статусом accepted или просто учитывать приглашения).

Ответ: обновлённое приглашение.

Ошибки: 403, 404.

5. Чат проекта
GET /projects/{project_id}/messages — получить сообщения чата проекта (только участники проекта: создатель или принятые заявки/приглашения).

Query: limit (default 50), offset (default 0).

Ответ: список сообщений с информацией об авторе (имя).

Ошибки: 403 — не участник; 404.

POST /projects/{project_id}/messages — отправить сообщение в чат (только участники).

Тело: { "text": str }

Ответ: созданное сообщение.

Ошибки: 403, 404.

6. Личный кабинет (агрегированные данные)
GET /dashboard — сводка для текущего пользователя.

Ответ: { "my_projects": [Project], "my_applications": [Application], "incoming_applications": [Application] (для моих проектов), "my_invitations": [Invitation], "unread_messages_count": int? }

Можно упростить: просто вернуть все списки.

Требования к Swagger-документации
Каждый эндпоинт должен иметь:

Краткое описание (summary).

Подробное описание (description), включая логику работы и ограничения.

Указание требуемой авторизации (через Depends с проверкой токена).

Описание всех параметров пути, query-параметров и тела запроса с примерами.

Описание возможных кодов ответа (200, 201, 400, 401, 403, 404) с примерами тел ошибок.

Используй Pydantic-модели для всех запросов и ответов, чтобы Swagger автоматически отображал схемы.

Настрой title, description, version в FastAPI(...).

Убедись, что документация доступна по /docs и /redoc.

Дополнительные требования
Запуск: приложение должно запускаться командой uvicorn main:app --reload (или python main.py). Все зависимости перечисли в requirements.txt.

Инициализация БД: при старте приложения создавай таблицы, если их нет. Можно добавить эндпоинт или скрипт для сброса БД (не обязательно).

Обработка ошибок: используй HTTPException с понятными сообщениями. Формат ошибки: { "detail": "сообщение" }.

CORS: разреши все origins (allow_origins=["*"]), чтобы фронтенд мог подключиться без проблем.

Тестовые данные: добавь скрипт или эндпоинт для заполнения БД тестовыми пользователями и проектами (опционально, но полезно для проверки).

Простота: не используй сложные паттерны (репозитории, сервисы, DI-контейнеры). Пиши максимально прямолинейно: роуты + SQLAlchemy-модели + Pydantic-схемы. Можно даже без SQLAlchemy — но с ним удобнее.

Пароли: можно хранить в открытом виде (для проекта-галочки допустимо) или использовать простой хеш (например, hashlib.sha256). Не усложняй.

Токены: генерируй UUID при логине, храни в словаре {token: user_id} в памяти. При перезапуске токены сбрасываются — это нормально.