import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { PROJECT_STATUS_LABEL, APP_STATUS_LABEL } from '../utils.js';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.dashboard().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert error">{error}</div>;
  if (!data) return <div className="muted">Загрузка…</div>;

  return (
    <div>
      <h1>Дашборд</h1>

      <div className="card">
        <h2>Мои проекты ({data.my_projects.length})</h2>
        {data.my_projects.length === 0 && <div className="muted">Пока нет. <Link to="/projects/new">Создать</Link></div>}
        {data.my_projects.map((p) => (
          <div key={p.id} className="list-item">
            <Link to={`/projects/${p.id}`}>{p.title}</Link>
            <span className={`tag ${p.status}`}>{PROJECT_STATUS_LABEL[p.status]}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Мои отклики ({data.my_applications.length})</h2>
        {data.my_applications.length === 0 && <div className="muted">Пока нет.</div>}
        {data.my_applications.map((a) => (
          <div key={a.id} className="list-item">
            <Link to={`/projects/${a.project?.id}`}>{a.project?.title || `Проект #${a.project_id}`}</Link>
            <span className={`tag ${a.status}`}>{APP_STATUS_LABEL[a.status]}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Входящие заявки ({data.incoming_applications.length})</h2>
        {data.incoming_applications.length === 0 && <div className="muted">Нет заявок.</div>}
        {data.incoming_applications.map((a) => (
          <div key={a.id} className="list-item">
            <div>
              <div><strong>{a.user?.full_name}</strong> → <Link to={`/projects/${a.project?.id}`}>{a.project?.title}</Link></div>
              {a.message && <div className="muted">«{a.message}»</div>}
            </div>
            <span className={`tag ${a.status}`}>{APP_STATUS_LABEL[a.status]}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Приглашения ({data.my_invitations.length})</h2>
        {data.my_invitations.length === 0 && <div className="muted">Пока нет.</div>}
        {data.my_invitations.map((i) => (
          <div key={i.id} className="list-item">
            <Link to={`/projects/${i.project?.id}`}>{i.project?.title}</Link>
            <span className={`tag ${i.status}`}>{APP_STATUS_LABEL[i.status]}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Непрочитанных сообщений: {data.unread_messages_count}</h2>
      </div>
    </div>
  );
}
