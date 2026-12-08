import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { APP_STATUS_LABEL, fmtDate } from '../utils.js';

export default function MyInvitationsPage() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const load = () => api.myInvitations().then(setItems).catch((e) => setError(e.message));

  useEffect(() => { load(); }, []);

  const answer = async (id, status) => {
    try { await api.updateInvitation(id, { status }); await load(); }
    catch (e) { setError(e.message); }
  };

  if (error) return <div className="alert error">{error}</div>;

  return (
    <div>
      <h1>Входящие приглашения</h1>
      {items.length === 0 && <div className="muted">Приглашений нет.</div>}
      {items.map((i) => (
        <div key={i.id} className="card">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <Link to={`/projects/${i.project?.id}`}><h2 style={{ margin: 0 }}>{i.project?.title}</h2></Link>
            <span className={`tag ${i.status}`}>{APP_STATUS_LABEL[i.status]}</span>
          </div>
          <div className="muted">От: {i.from_user?.full_name} · {fmtDate(i.created_at)}</div>
          {i.message && <p>«{i.message}»</p>}
          {i.status === 'pending' && (
            <div className="row">
              <button className="success" onClick={() => answer(i.id, 'accepted')}>Принять</button>
              <button className="danger" onClick={() => answer(i.id, 'rejected')}>Отклонить</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
