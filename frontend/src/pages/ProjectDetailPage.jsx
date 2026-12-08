import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PROJECT_STATUS_LABEL, APP_STATUS_LABEL, fmtDate } from '../utils.js';
import ChatBox from '../components/ChatBox.jsx';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const projectId = Number(id);
  const { user } = useAuth();
  const nav = useNavigate();

  const [project, setProject] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('info');

  const [myApps, setMyApps] = useState([]);
  const [applications, setApplications] = useState([]);
  const [applyMessage, setApplyMessage] = useState('');
  const [inviteId, setInviteId] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '', required_roles: '', status: '' });
  const [busy, setBusy] = useState(false);

  const isCreator = user && project && project.creator_id === user.id;
  const isMember = user && project && project.members?.some((m) => m.id === user.id);
  const myApplication = myApps.find((a) => a.project?.id === projectId);

  const load = async () => {
    setError('');
    try {
      const p = await api.getProject(projectId);
      setProject(p);
      if (user && p.creator_id === user.id) {
        try { setApplications(await api.projectApplications(projectId)); } catch {}
      }
      if (user) {
        try { setMyApps(await api.myApplications()); } catch {}
      }
    } catch (e) { setError(e.message); }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [projectId, user?.id]);

  const onApply = async () => {
    setBusy(true); setError('');
    try {
      await api.apply(projectId, { message: applyMessage || undefined });
      setApplyMessage('');
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const onUpdateApp = async (appId, status) => {
    try { await api.updateApplication(appId, { status }); await load(); }
    catch (e) { setError(e.message); }
  };

  const onInvite = async () => {
    if (!inviteId) return;
    setBusy(true); setError('');
    try {
      await api.invite(projectId, { to_user_id: Number(inviteId), message: inviteMessage || undefined });
      setInviteId(''); setInviteMessage('');
      alert('Приглашение отправлено');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const startEdit = () => {
    setEditForm({
      title: project.title, description: project.description,
      required_roles: project.required_roles, status: project.status,
    });
    setEditing(true);
  };

  const onSaveEdit = async () => {
    setBusy(true); setError('');
    try {
      const payload = {};
      Object.entries(editForm).forEach(([k, v]) => { if (v !== '' && v !== project[k]) payload[k] = v; });
      await api.updateProject(projectId, payload);
      setEditing(false);
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const onDelete = async () => {
    if (!confirm('Удалить проект? Действие необратимо.')) return;
    try { await api.deleteProject(projectId); nav('/projects'); }
    catch (e) { setError(e.message); }
  };

  if (error && !project) return <div className="alert error">{error}</div>;
  if (!project) return <div className="muted">Загрузка…</div>;

  return (
    <div>
      {error && <div className="alert error">{error}</div>}

      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h1 style={{ margin: 0 }}>{project.title}</h1>
          <span className={`tag ${project.status}`}>{PROJECT_STATUS_LABEL[project.status] || project.status}</span>
        </div>
        <p className="meta">
          Создан: {fmtDate(project.created_at)} · ID: {project.id} · Заявок: {project.applications_count}
        </p>
        {!editing ? (
          <>
            <p>{project.description}</p>
            <p><strong>Требуются:</strong> {project.required_roles}</p>
            <p><strong>Создатель:</strong> {project.creator?.full_name} (id {project.creator?.id})</p>
            {project.creator?.skills && <p className="muted">Навыки автора: {project.creator.skills}</p>}
          </>
        ) : (
          <>
            <label>Название <input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></label>
            <label>Описание <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></label>
            <label>Роли <input value={editForm.required_roles} onChange={(e) => setEditForm({ ...editForm, required_roles: e.target.value })} /></label>
            <label>Статус
              <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                <option value="recruiting">Набор</option>
                <option value="team_assembled">Команда собрана</option>
                <option value="closed">Закрыт</option>
              </select>
            </label>
            <div className="row">
              <button onClick={onSaveEdit} disabled={busy}>Сохранить</button>
              <button className="secondary" onClick={() => setEditing(false)}>Отмена</button>
            </div>
          </>
        )}

        {isCreator && !editing && (
          <div className="row" style={{ marginTop: 12 }}>
            <button className="secondary" onClick={startEdit}>Редактировать</button>
            <button className="danger" onClick={onDelete}>Удалить</button>
            {project.status === 'recruiting' && (
              <button className="success" onClick={() => api.updateProject(projectId, { status: 'team_assembled' }).then(load)}>
                Собрать команду
              </button>
            )}
          </div>
        )}

        <div style={{ marginTop: 12 }}>
          <strong>Участники:</strong>
          {project.members?.length ? (
            <ul>{project.members.map((m) => (
              <li key={m.id}>
                <Link to={`/profile`}>{m.full_name}</Link> <span className="muted">{m.skills}</span>
              </li>
            ))}</ul>
          ) : <span className="muted"> пока никого</span>}
        </div>

        {!isCreator && user && !isMember && (
          <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            {myApplication ? (
              <div className="alert">
                Ваша заявка: <span className={`tag ${myApplication.status}`}>{APP_STATUS_LABEL[myApplication.status]}</span>
              </div>
            ) : project.status === 'recruiting' ? (
              <>
                <label>Сообщение (необязательно)
                  <input value={applyMessage} onChange={(e) => setApplyMessage(e.target.value)} />
                </label>
                <button onClick={onApply} disabled={busy}>Подать заявку</button>
              </>
            ) : <div className="muted">Проект не принимает заявки.</div>}
          </div>
        )}

        {!user && (
          <div className="muted" style={{ marginTop: 12 }}>
            <Link to="/login">Войдите</Link>, чтобы подать заявку.
          </div>
        )}
      </div>

      {(isCreator || isMember) && (
        <>
          <div className="tabs">
            <button className={tab === 'info' ? 'active' : ''} onClick={() => setTab('info')}>Обзор</button>
            {isCreator && <button className={tab === 'apps' ? 'active' : ''} onClick={() => setTab('apps')}>Заявки ({applications.length})</button>}
            {isCreator && <button className={tab === 'invite' ? 'active' : ''} onClick={() => setTab('invite')}>Пригласить</button>}
            <button className={tab === 'chat' ? 'active' : ''} onClick={() => setTab('chat')}>Чат</button>
          </div>

          {tab === 'info' && (
            <div className="card">
              <p className="muted">Выберите вкладку выше.</p>
            </div>
          )}

          {tab === 'apps' && isCreator && (
            <div className="card">
              <h2>Заявки</h2>
              {applications.length === 0 && <div className="muted">Заявок нет.</div>}
              {applications.map((a) => (
                <div key={a.id} className="list-item">
                  <div>
                    <div><strong>{a.user?.full_name}</strong> <span className={`tag ${a.status}`}>{APP_STATUS_LABEL[a.status]}</span></div>
                    <div className="muted">{a.user?.skills}</div>
                    {a.message && <div style={{ marginTop: 4 }}>{a.message}</div>}
                    <div className="muted">Подана: {fmtDate(a.created_at)}</div>
                  </div>
                  {a.status === 'pending' && (
                    <div className="row">
                      <button className="success small" onClick={() => onUpdateApp(a.id, 'accepted')}>Принять</button>
                      <button className="danger small" onClick={() => onUpdateApp(a.id, 'rejected')}>Отклонить</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'invite' && isCreator && (
            <div className="card">
              <h2>Пригласить пользователя</h2>
              <label>ID пользователя *
                <input type="number" value={inviteId} onChange={(e) => setInviteId(e.target.value)} />
              </label>
              <label>Сообщение
                <input value={inviteMessage} onChange={(e) => setInviteMessage(e.target.value)} />
              </label>
              <button onClick={onInvite} disabled={busy || !inviteId}>Отправить приглашение</button>
            </div>
          )}

          {tab === 'chat' && (
            <div className="card">
              <h2>Чат проекта</h2>
              <ChatBox projectId={projectId} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
