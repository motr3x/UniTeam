import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { APP_STATUS_LABEL, fmtDate } from '../utils.js';

export default function MyApplicationsPage() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.myApplications().then(setItems).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert error">{error}</div>;

  return (
    <div>
      <h1>Мои отклики</h1>
      {items.length === 0 && <div className="muted">Пока нет откликов.</div>}
      {items.map((a) => (
        <div key={a.id} className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Link to={`/projects/${a.project?.id}`}><h2 style={{ margin: 0 }}>{a.project?.title}</h2></Link>
            <span className={`tag ${a.status}`}>{APP_STATUS_LABEL[a.status]}</span>
          </div>
          {a.message && <p>«{a.message}»</p>}
          <div className="muted">Отправлено: {fmtDate(a.created_at)}</div>
        </div>
      ))}
    </div>
  );
}
