import hashlib
import uuid
from datetime import datetime
from typing import List, Literal, Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import (Column, DateTime, ForeignKey, Integer, String, Text,
                        create_engine, func, or_)
from sqlalchemy.orm import Session, declarative_base, sessionmaker

# ---------------------------------------------------------------- БД
engine = create_engine("sqlite:///./uniteam.db", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, autoincrement=True)
    email = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    group = Column(String)
    course = Column(Integer)
    direction = Column(String)
    skills = Column(Text)
    interests = Column(Text)
    about = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    required_roles = Column(Text, nullable=False)
    status = Column(String, default="recruiting")
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Application(Base):
    __tablename__ = "applications"
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    message = Column(Text)
    status = Column(String, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)


class Invitation(Base):
    __tablename__ = "invitations"
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    from_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    to_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    message = Column(Text)
    status = Column(String, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)


class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


Base.metadata.create_all(engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------------------------------------------------------- Схемы
class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    email: str = Field(..., examples=["ivanov@ystu.ru"])
    password: str = Field(..., examples=["secret"])
    full_name: str = Field(..., examples=["Иванов Иван Иванович"])
    group: Optional[str] = Field(None, examples=["ИСТ-31"])
    course: Optional[int] = Field(None, examples=[3])
    direction: Optional[str] = Field(None, examples=["Информационные системы"])
    skills: Optional[str] = Field(None, examples=["Python, SQL, дизайн"])
    interests: Optional[str] = Field(None, examples=["ML, веб"])
    about: Optional[str] = Field(None, examples=["Люблю делать проекты"])


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    group: Optional[str] = None
    course: Optional[int] = None
    direction: Optional[str] = None
    skills: Optional[str] = None
    interests: Optional[str] = None
    about: Optional[str] = None


class UserOut(ORM):
    id: int
    email: str
    full_name: str
    group: Optional[str] = None
    course: Optional[int] = None
    direction: Optional[str] = None
    skills: Optional[str] = None
    interests: Optional[str] = None
    about: Optional[str] = None
    created_at: Optional[datetime] = None


class UserPublic(ORM):
    id: int
    full_name: str
    group: Optional[str] = None
    course: Optional[int] = None
    direction: Optional[str] = None
    skills: Optional[str] = None
    interests: Optional[str] = None
    about: Optional[str] = None


class UserShort(ORM):
    id: int
    full_name: str
    skills: Optional[str] = None


class LoginIn(BaseModel):
    email: str = Field(..., examples=["ivanov@ystu.ru"])
    password: str = Field(..., examples=["secret"])


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int


class ProjectCreate(BaseModel):
    title: str = Field(..., examples=["Мобильное приложение для кампуса"])
    description: str = Field(..., examples=["Делаем приложение с расписанием"])
    required_roles: str = Field(..., examples=["Python-разработчик, Дизайнер"])


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    required_roles: Optional[str] = None
    status: Optional[Literal["recruiting", "team_assembled", "closed"]] = None


class ProjectOut(ORM):
    id: int
    title: str
    description: str
    required_roles: str
    status: str
    creator_id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectList(BaseModel):
    items: List[ProjectOut]
    total: int
    limit: int
    offset: int


class ProjectDetail(ProjectOut):
    creator: UserShort
    members: List[UserShort]
    applications_count: int


class ApplicationCreate(BaseModel):
    message: Optional[str] = Field(None, examples=["Хочу в команду!"])


class StatusUpdate(BaseModel):
    status: Literal["accepted", "rejected"]


class ApplicationOut(ORM):
    id: int
    project_id: int
    user_id: int
    message: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None
    user: Optional[UserShort] = None
    project: Optional[ProjectOut] = None


class InvitationCreate(BaseModel):
    to_user_id: int
    message: Optional[str] = None


class InvitationOut(ORM):
    id: int
    project_id: int
    from_user_id: int
    to_user_id: int
    message: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None
    project: Optional[ProjectOut] = None
    from_user: Optional[UserShort] = None


class MessageCreate(BaseModel):
    text: str = Field(..., examples=["Привет, команда!"])


class MessageOut(ORM):
    id: int
    project_id: int
    user_id: int
    text: str
    created_at: Optional[datetime] = None
    author_name: Optional[str] = None


class Dashboard(BaseModel):
    my_projects: List[ProjectOut]
    my_applications: List[ApplicationOut]
    incoming_applications: List[ApplicationOut]
    my_invitations: List[InvitationOut]
    unread_messages_count: int


class Err(BaseModel):
    detail: str


def errs(*codes):
    msgs = {
        400: "Некорректный запрос",
        401: "Не авторизован",
        403: "Доступ запрещён",
        404: "Не найдено",
    }
    return {c: {"model": Err, "description": msgs[c],
                "content": {"application/json": {"example": {"detail": msgs[c]}}}} for c in codes}


# ---------------------------------------------------------------- Приложение
app = FastAPI(
    title="UniTeam ЯГТУ API",
    description="Backend для поиска междисциплинарных команд в ЯГТУ. "
                "Авторизация: `Authorization: Bearer <token>`, токен выдаёт `/auth/login`.",
    version="1.0.0",
)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

TOKENS: dict = {}
bearer = HTTPBearer(auto_error=False, description="Токен из /auth/login")


def hash_pw(p: str) -> str:
    return hashlib.sha256(p.encode()).hexdigest()


def current_user(cred: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
                 db: Session = Depends(get_db)) -> User:
    if cred is None or cred.credentials not in TOKENS:
        raise HTTPException(401, "Не авторизован")
    user = db.get(User, TOKENS[cred.credentials])
    if user is None:
        raise HTTPException(401, "Не авторизован")
    return user


def get_project_or_404(db: Session, project_id: int) -> Project:
    p = db.get(Project, project_id)
    if p is None:
        raise HTTPException(404, "Проект не найден")
    return p


def is_member(db: Session, project: Project, user_id: int) -> bool:
    if project.creator_id == user_id:
        return True
    return db.query(Application).filter_by(
        project_id=project.id, user_id=user_id, status="accepted").first() is not None


def app_out(db: Session, a: Application, with_user=True, with_project=True) -> ApplicationOut:
    out = ApplicationOut.model_validate(a)
    if with_user:
        out.user = UserShort.model_validate(db.get(User, a.user_id))
    if with_project:
        out.project = ProjectOut.model_validate(db.get(Project, a.project_id))
    return out


def inv_out(db: Session, i: Invitation) -> InvitationOut:
    out = InvitationOut.model_validate(i)
    out.project = ProjectOut.model_validate(db.get(Project, i.project_id))
    out.from_user = UserShort.model_validate(db.get(User, i.from_user_id))
    return out


# ---------------------------------------------------------------- Auth / users
@app.post("/auth/register", response_model=UserOut, status_code=201, tags=["Auth"],
          summary="Регистрация", responses=errs(400))
def register(data: UserCreate, db: Session = Depends(get_db)):
    """Создаёт пользователя. Ошибка 400, если email уже занят."""
    if db.query(User).filter_by(email=data.email).first():
        raise HTTPException(400, "Email уже занят")
    user = User(**data.model_dump())
    user.password = hash_pw(data.password)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/auth/login", response_model=TokenOut, tags=["Auth"], summary="Вход", responses=errs(401))
def login(data: LoginIn, db: Session = Depends(get_db)):
    """Возвращает Bearer-токен (хранится в памяти до перезапуска сервера)."""
    user = db.query(User).filter_by(email=data.email, password=hash_pw(data.password)).first()
    if not user:
        raise HTTPException(401, "Неверный email или пароль")
    token = str(uuid.uuid4())
    TOKENS[token] = user.id
    return TokenOut(access_token=token, user_id=user.id)


@app.get("/users/me", response_model=UserOut, tags=["Users"], summary="Мой профиль", responses=errs(401))
def get_me(user: User = Depends(current_user)):
    """Полный профиль текущего пользователя. Требует авторизации."""
    return user


@app.put("/users/me", response_model=UserOut, tags=["Users"], summary="Обновить профиль",
         responses=errs(401))
def update_me(data: UserUpdate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Обновляет переданные поля профиля (кроме id, email, password)."""
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user


@app.get("/users/{user_id}", response_model=UserPublic, tags=["Users"], summary="Публичный профиль",
         responses=errs(404))
def get_user(user_id: int, db: Session = Depends(get_db)):
    """Публичный профиль (без email и пароля)."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "Пользователь не найден")
    return user


# ---------------------------------------------------------------- Projects
@app.post("/projects", response_model=ProjectOut, status_code=201, tags=["Projects"],
          summary="Создать проект", responses=errs(401))
def create_project(data: ProjectCreate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Создаёт проект со статусом `recruiting`. Требует авторизации."""
    p = Project(**data.model_dump(), creator_id=user.id, status="recruiting")
    db.add(p)
    db.commit()
    db.refresh(p)
    return p


@app.get("/projects", response_model=ProjectList, tags=["Projects"], summary="Список проектов")
def list_projects(
    search: Optional[str] = Query(None, description="Поиск по title и description"),
    status: Optional[Literal["recruiting", "team_assembled", "closed"]] = Query(None, description="Статус"),
    skill: Optional[str] = Query(None, description="Поиск по required_roles"),
    creator_id: Optional[int] = Query(None, description="ID создателя"),
    limit: int = Query(20, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """Список проектов с фильтрами и пагинацией."""
    q = db.query(Project)
    if search:
        like = f"%{search}%"
        q = q.filter(or_(Project.title.like(like), Project.description.like(like)))
    if status:
        q = q.filter(Project.status == status)
    if skill:
        q = q.filter(Project.required_roles.like(f"%{skill}%"))
    if creator_id is not None:
        q = q.filter(Project.creator_id == creator_id)
    total = q.count()
    items = q.order_by(Project.created_at.desc()).offset(offset).limit(limit).all()
    return ProjectList(items=items, total=total, limit=limit, offset=offset)


# ВАЖНО: /projects/my объявлен до /projects/{project_id}
@app.get("/projects/my", response_model=List[ProjectOut], tags=["Projects"],
         summary="Мои проекты", responses=errs(401))
def my_projects(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Проекты, где текущий пользователь — создатель."""
    return db.query(Project).filter_by(creator_id=user.id).order_by(Project.created_at.desc()).all()


@app.get("/projects/{project_id}", response_model=ProjectDetail, tags=["Projects"],
         summary="Карточка проекта", responses=errs(404))
def get_project(project_id: int, db: Session = Depends(get_db)):
    """Проект + создатель + участники (принятые заявки) + количество заявок."""
    p = get_project_or_404(db, project_id)
    accepted = db.query(User).join(Application, Application.user_id == User.id).filter(
        Application.project_id == p.id, Application.status == "accepted").all()
    cnt = db.query(func.count(Application.id)).filter_by(project_id=p.id).scalar()
    return ProjectDetail.model_validate({
        **ProjectOut.model_validate(p).model_dump(),
        "creator": UserShort.model_validate(db.get(User, p.creator_id)),
        "members": [UserShort.model_validate(u) for u in accepted],
        "applications_count": cnt,
    })


@app.put("/projects/{project_id}", response_model=ProjectOut, tags=["Projects"],
         summary="Обновить проект", responses=errs(401, 403, 404))
def update_project(project_id: int, data: ProjectUpdate, user: User = Depends(current_user),
                   db: Session = Depends(get_db)):
    """Только создатель. Можно менять title, description, required_roles, status."""
    p = get_project_or_404(db, project_id)
    if p.creator_id != user.id:
        raise HTTPException(403, "Только создатель может изменять проект")
    for k, v in data.model_dump(exclude_unset=True).items():
        if v is not None:
            setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return p


@app.delete("/projects/{project_id}", status_code=204, tags=["Projects"],
            summary="Удалить проект", responses=errs(401, 403, 404))
def delete_project(project_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Только создатель. Вместе с проектом удаляются заявки, приглашения и сообщения."""
    p = get_project_or_404(db, project_id)
    if p.creator_id != user.id:
        raise HTTPException(403, "Только создатель может удалить проект")
    for model in (Application, Invitation, Message):
        db.query(model).filter_by(project_id=p.id).delete()
    db.delete(p)
    db.commit()


# ---------------------------------------------------------------- Applications
@app.post("/projects/{project_id}/applications", response_model=ApplicationOut, status_code=201,
          tags=["Applications"], summary="Откликнуться на проект", responses=errs(400, 401, 403, 404))
def create_application(project_id: int, data: ApplicationCreate, user: User = Depends(current_user),
                       db: Session = Depends(get_db)):
    """Нельзя откликаться на свой проект, повторно, и на проект не в статусе `recruiting`."""
    p = get_project_or_404(db, project_id)
    if p.creator_id == user.id:
        raise HTTPException(403, "Создатель не может откликнуться на свой проект")
    if p.status != "recruiting":
        raise HTTPException(400, "Проект не в статусе набора")
    if db.query(Application).filter_by(project_id=p.id, user_id=user.id).first():
        raise HTTPException(400, "Вы уже откликались на этот проект")
    a = Application(project_id=p.id, user_id=user.id, message=data.message, status="pending")
    db.add(a)
    db.commit()
    db.refresh(a)
    return app_out(db, a)


@app.get("/projects/{project_id}/applications", response_model=List[ApplicationOut],
         tags=["Applications"], summary="Заявки на проект", responses=errs(401, 403, 404))
def project_applications(project_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Только создатель проекта."""
    p = get_project_or_404(db, project_id)
    if p.creator_id != user.id:
        raise HTTPException(403, "Только создатель видит заявки")
    items = db.query(Application).filter_by(project_id=p.id).order_by(Application.created_at.desc()).all()
    return [app_out(db, a, with_project=False) for a in items]


@app.get("/applications/my", response_model=List[ApplicationOut], tags=["Applications"],
         summary="Мои отклики", responses=errs(401))
def my_applications(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Заявки, поданные текущим пользователем, с информацией о проекте."""
    items = db.query(Application).filter_by(user_id=user.id).order_by(Application.created_at.desc()).all()
    return [app_out(db, a, with_user=False) for a in items]


@app.put("/applications/{application_id}", response_model=ApplicationOut, tags=["Applications"],
         summary="Принять/отклонить заявку", responses=errs(401, 403, 404))
def update_application(application_id: int, data: StatusUpdate, user: User = Depends(current_user),
                       db: Session = Depends(get_db)):
    """Только создатель проекта. accepted — пользователь становится участником."""
    a = db.get(Application, application_id)
    if not a:
        raise HTTPException(404, "Заявка не найдена")
    p = db.get(Project, a.project_id)
    if p.creator_id != user.id:
        raise HTTPException(403, "Только создатель проекта может менять статус заявки")
    a.status = data.status
    db.commit()
    db.refresh(a)
    return app_out(db, a)


# ---------------------------------------------------------------- Invitations
@app.post("/projects/{project_id}/invitations", response_model=InvitationOut, status_code=201,
          tags=["Invitations"], summary="Пригласить в проект", responses=errs(400, 401, 403, 404))
def create_invitation(project_id: int, data: InvitationCreate, user: User = Depends(current_user),
                      db: Session = Depends(get_db)):
    """Только создатель. Нельзя пригласить повторно, себя или уже участника."""
    p = get_project_or_404(db, project_id)
    if p.creator_id != user.id:
        raise HTTPException(403, "Только создатель может приглашать")
    if not db.get(User, data.to_user_id):
        raise HTTPException(404, "Пользователь не найден")
    if data.to_user_id == user.id or is_member(db, p, data.to_user_id):
        raise HTTPException(400, "Пользователь уже участник проекта")
    if db.query(Invitation).filter_by(project_id=p.id, to_user_id=data.to_user_id, status="pending").first():
        raise HTTPException(400, "Пользователь уже приглашён")
    i = Invitation(project_id=p.id, from_user_id=user.id, to_user_id=data.to_user_id,
                   message=data.message, status="pending")
    db.add(i)
    db.commit()
    db.refresh(i)
    return inv_out(db, i)


@app.get("/invitations/my", response_model=List[InvitationOut], tags=["Invitations"],
         summary="Мои входящие приглашения", responses=errs(401))
def my_invitations(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Приглашения, адресованные текущему пользователю."""
    items = db.query(Invitation).filter_by(to_user_id=user.id).order_by(Invitation.created_at.desc()).all()
    return [inv_out(db, i) for i in items]


@app.put("/invitations/{invitation_id}", response_model=InvitationOut, tags=["Invitations"],
         summary="Принять/отклонить приглашение", responses=errs(401, 403, 404))
def update_invitation(invitation_id: int, data: StatusUpdate, user: User = Depends(current_user),
                      db: Session = Depends(get_db)):
    """Только получатель. При accepted создаётся/обновляется принятая заявка (участник)."""
    i = db.get(Invitation, invitation_id)
    if not i:
        raise HTTPException(404, "Приглашение не найдено")
    if i.to_user_id != user.id:
        raise HTTPException(403, "Это приглашение адресовано не вам")
    i.status = data.status
    if data.status == "accepted":
        a = db.query(Application).filter_by(project_id=i.project_id, user_id=user.id).first()
        if a:
            a.status = "accepted"
        else:
            db.add(Application(project_id=i.project_id, user_id=user.id,
                               message="Принял приглашение", status="accepted"))
    db.commit()
    db.refresh(i)
    return inv_out(db, i)


# ---------------------------------------------------------------- Chat
@app.get("/projects/{project_id}/messages", response_model=List[MessageOut], tags=["Chat"],
         summary="Сообщения чата", responses=errs(401, 403, 404))
def get_messages(project_id: int, limit: int = Query(50, ge=1, le=500), offset: int = Query(0, ge=0),
                 user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Только участники проекта (создатель или принятые). Сортировка по времени."""
    p = get_project_or_404(db, project_id)
    if not is_member(db, p, user.id):
        raise HTTPException(403, "Вы не участник проекта")
    msgs = db.query(Message).filter_by(project_id=p.id).order_by(Message.created_at).offset(offset).limit(limit).all()
    result = []
    for m in msgs:
        o = MessageOut.model_validate(m)
        o.author_name = db.get(User, m.user_id).full_name
        result.append(o)
    return result


@app.post("/projects/{project_id}/messages", response_model=MessageOut, status_code=201, tags=["Chat"],
          summary="Отправить сообщение", responses=errs(401, 403, 404))
def send_message(project_id: int, data: MessageCreate, user: User = Depends(current_user),
                 db: Session = Depends(get_db)):
    """Только участники проекта."""
    p = get_project_or_404(db, project_id)
    if not is_member(db, p, user.id):
        raise HTTPException(403, "Вы не участник проекта")
    m = Message(project_id=p.id, user_id=user.id, text=data.text)
    db.add(m)
    db.commit()
    db.refresh(m)
    o = MessageOut.model_validate(m)
    o.author_name = user.full_name
    return o


# ---------------------------------------------------------------- Dashboard
@app.get("/dashboard", response_model=Dashboard, tags=["Dashboard"], summary="Личный кабинет",
         responses=errs(401))
def dashboard(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Мои проекты, мои отклики, входящие заявки на мои проекты, мои приглашения
    и число сообщений от других участников в моих проектах (упрощённо)."""
    projects = db.query(Project).filter_by(creator_id=user.id).all()
    ids = [p.id for p in projects]
    joined = [a.project_id for a in db.query(Application).filter_by(user_id=user.id, status="accepted").all()]
    incoming = db.query(Application).filter(Application.project_id.in_(ids)).all() if ids else []
    unread = db.query(func.count(Message.id)).filter(
        Message.project_id.in_(ids + joined), Message.user_id != user.id).scalar() if (ids or joined) else 0
    return Dashboard(
        my_projects=projects,
        my_applications=[app_out(db, a, with_user=False) for a in
                         db.query(Application).filter_by(user_id=user.id).all()],
        incoming_applications=[app_out(db, a) for a in incoming],
        my_invitations=[inv_out(db, i) for i in db.query(Invitation).filter_by(to_user_id=user.id).all()],
        unread_messages_count=unread,
    )


# ---------------------------------------------------------------- Тестовые данные
@app.post("/seed", tags=["Dev"], summary="Заполнить БД тестовыми данными")
def seed(db: Session = Depends(get_db)):
    """Создаёт 3 пользователей (пароль `123456`) и 2 проекта. Повторный вызов ничего не делает."""
    if db.query(User).count():
        return {"detail": "БД уже содержит данные"}
    users = [
        User(email="ivan@ystu.ru", password=hash_pw("123456"), full_name="Иван Иванов", group="ИСТ-31",
             course=3, direction="Информационные системы", skills="Python, SQL"),
        User(email="anna@ystu.ru", password=hash_pw("123456"), full_name="Анна Петрова", group="Д-21",
             course=2, direction="Дизайн", skills="Figma, дизайн"),
        User(email="petr@ystu.ru", password=hash_pw("123456"), full_name="Пётр Сидоров", group="ИСТ-41",
             course=4, direction="Информационные системы", skills="JavaScript, React"),
    ]
    db.add_all(users)
    db.commit()
    db.add_all([
        Project(title="Приложение для кампуса", description="Расписание и новости ЯГТУ",
                required_roles="Python-разработчик, Дизайнер", creator_id=users[0].id),
        Project(title="Сайт кафедры", description="Новый сайт кафедры", required_roles="Frontend, Дизайнер",
                creator_id=users[1].id),
    ])
    db.commit()
    return {"detail": "Тестовые данные добавлены"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", reload=True)

