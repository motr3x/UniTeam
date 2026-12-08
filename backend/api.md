UniTeam ЯГТУ API — шпаргалка для фронтенда
Base URL: http://127.0.0.1:8000. Swagger: /docs, ReDoc: /redoc. CORS: разрешены все origins.
Заголовки
Для запросов с телом: Content-Type: application/json.
Для ручек с 🔒: Authorization: Bearer <access_token>.
Токен выдаёт /auth/login. Он хранится в памяти сервера и сбрасывается при его перезапуске. После перезапуска будет 401, нужно залогиниться заново.
Формат ошибок
{ "detail": "сообщение" }. Коды: 400 (неверный запрос), 401 (нет или неверный токен), 403 (нет прав), 404 (не найдено), 422 (ошибка валидации FastAPI).
Статусы
Проект: recruiting | team_assembled | closed.
Заявка и приглашение: pending | accepted | rejected.
 
1. Auth
POST /auth/register → 201
Регистрация.
{
  "email": "ivanov@ystu.ru",        // обязательно, уникальный, это логин
  "password": "secret",             // обязательно
  "full_name": "Иванов Иван",       // обязательно
  "group": "ИСТ-31",                // необязательно
  "course": 3,                      // необязательно, int
  "direction": "Информационные системы", // необязательно
  "skills": "Python, SQL, дизайн",  // необязательно, через запятую
  "interests": "ML, веб",           // необязательно, через запятую
  "about": "Текст о себе"           // необязательно
}
Ответ: UserOut (без пароля). Ошибки: 400 «Email уже занят».
POST /auth/login → 200
{ "email": "ivanov@ystu.ru", "password": "secret" }
Ответ: { "access_token": "uuid", "token_type": "bearer", "user_id": 1 } Ошибки: 401.
 
2. Users
GET /users/me 🔒
Свой полный профиль. Ответ UserOut: id, email, full_name, group, course, direction, skills, interests, about, created_at.
PUT /users/me 🔒
Все поля необязательны, передавай только изменяемые. Email и пароль менять нельзя.
{ "full_name": "", "group": "", "course": 3, "direction": "", "skills": "", "interests": "", "about": "" }
Ответ: UserOut.
GET /users/{user_id}
Публичный профиль, без авторизации. Ответ: id, full_name, group, course, direction, skills, interests, about (без email). Ошибки: 404.
 
3. Projects
POST /projects 🔒 → 201
{
  "title": "Приложение для кампуса",       // обязательно
  "description": "Описание",               // обязательно
  "required_roles": "Python-разработчик, Дизайнер" // обязательно, через запятую
}
Ответ ProjectOut: id, title, description, required_roles, status, creator_id, created_at, updated_at. Статус сразу recruiting.
GET /projects
Query-параметры, все необязательные:
search: поиск по title и description.
status: recruiting | team_assembled | closed.
skill: поиск по required_roles.
creator_id: int.
limit: по умолчанию 20, от 1 до 200.
offset: по умолчанию 0.
Ответ: { "items": [ProjectOut], "total": 42, "limit": 20, "offset": 0 }
GET /projects/my 🔒
Проекты, где я создатель. Ответ: [ProjectOut].
GET /projects/{project_id}
Карточка проекта. Ответ:
{
  "...ProjectOut": "все поля проекта",
  "creator": { "id": 1, "full_name": "", "skills": "" },
  "members": [ { "id": 2, "full_name": "", "skills": "" } ],  // принятые заявки
  "applications_count": 3
}
Ошибки: 404.
PUT /projects/{project_id} 🔒 (только создатель)
Все поля необязательны.
{ "title": "", "description": "", "required_roles": "", "status": "team_assembled" }
Ответ: ProjectOut. Ошибки: 401, 403, 404. Команду вручную собирают этой ручкой: меняют status на team_assembled.
DELETE /projects/{project_id} 🔒 (только создатель) → 204
Тела ответа нет. Вместе с проектом удаляются заявки, приглашения и сообщения. Ошибки: 401, 403, 404.
 
4. Applications (отклики)
POST /projects/{project_id}/applications 🔒 → 201
{ "message": "Хочу в команду!" }   // необязательно
Ответ ApplicationOut:
{ "id": 1, "project_id": 1, "user_id": 2, "message": "", "status": "pending",
  "created_at": "", "user": { "id": 2, "full_name": "", "skills": "" }, "project": { "...ProjectOut" } }
Ошибки:
400: уже откликался, или проект не в статусе recruiting.
403: создатель откликается на свой проект.
404: проект не найден.
GET /projects/{project_id}/applications 🔒 (только создатель)
Ответ: [ApplicationOut]. В каждой заявке есть user (имя, skills) и message, project равен null. Ошибки: 403, 404.
GET /applications/my 🔒
Мои отклики. Ответ: [ApplicationOut]. В каждой заявке есть project, user равен null.
PUT /applications/{application_id} 🔒 (только создатель проекта)
{ "status": "accepted" }   // или "rejected"
Ответ: ApplicationOut. Принятый пользователь становится участником: попадает в members и получает доступ к чату. Ошибки: 403, 404.
 
5. Invitations
POST /projects/{project_id}/invitations 🔒 (только создатель) → 201
{ "to_user_id": 2, "message": "Приглашаю в команду" }  // message необязательно
Ответ InvitationOut:
{ "id": 1, "project_id": 1, "from_user_id": 1, "to_user_id": 2, "message": "",
  "status": "pending", "created_at": "",
  "project": { "...ProjectOut" }, "from_user": { "id": 1, "full_name": "", "skills": "" } }
Ошибки:
400: уже приглашён, или пользователь уже участник, или это сам создатель.
403: не создатель.
404: проект или пользователь не найден.
GET /invitations/my 🔒
Входящие приглашения. Ответ: [InvitationOut].
PUT /invitations/{invitation_id} 🔒 (только получатель)
{ "status": "accepted" }   // или "rejected"
Ответ: InvitationOut. При accepted пользователь становится участником проекта. Ошибки: 403, 404.
 
6. Chat (только участники: создатель и принятые)
GET /projects/{project_id}/messages 🔒
Query-параметры: limit (по умолчанию 50, от 1 до 500), offset (по умолчанию 0). Ответ: [ { "id", "project_id", "user_id", "text", "created_at", "author_name" } ], сортировка от старых к новым. Ошибки: 403 (не участник), 404.
POST /projects/{project_id}/messages 🔒 → 201
{ "text": "Привет, команда!" }
Ответ: MessageOut (как выше). Ошибки: 403, 404.
 
7. Dashboard
GET /dashboard 🔒
{
  "my_projects": [ProjectOut],
  "my_applications": [ApplicationOut],        // с project
  "incoming_applications": [ApplicationOut],  // на мои проекты, с user и project
  "my_invitations": [InvitationOut],
  "unread_messages_count": 0                  // упрощённо: сообщения других участников в моих проектах
}
 
Dev
POST /seed
Заполняет БД тестовыми данными: пользователи ivan@ystu.ru, anna@ystu.ru, petr@ystu.ru, пароль у всех 123456. Повторный вызов ничего не делает.