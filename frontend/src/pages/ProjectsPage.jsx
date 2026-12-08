import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ProjectCard from '../components/ProjectCard.jsx';

export default function ProjectsPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [skill, setSkill] = useState('');
  const [offset, setOffset] = useState(0);
  const limit = 10;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async (resetOffset = false) => {
    const off = resetOffset ? 0 : offset;
    if (resetOffset) setOffset(0);
    setBusy(true); setError('');
    try {
      const res = await api.listProjects({ search, status, skill, limit, offset: off });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  useEffect(() => { load(true); /* eslint-disable-next-line */ }, []);

  const onFilter = (e) => { e.preventDefault(); load(true); };

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Проекты</h1>
        <Link to="/projects/new"><button>Создать проект</button></Link>
      </div>

      <form className="card row" onSubmit={onFilter} style={{ gap: 8 }}>
        <input placeholder="Поиск…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 2, margin: 0 }} />
        <input placeholder="Навык" value={skill} onChange={(e) => setSkill(e.target.value)} style={{ flex: 1, margin: 0 }} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ flex: 1, margin: 0 }}>
          <option value="">Все статусы</option>
          <option value="recruiting">Набор</option>
          <option value="team_assembled">Команда собрана</option>
          <option value="closed">Закрыт</option>
        </select>
        <button type="submit" disabled={busy}>Найти</button>
      </form>

      {error && <div className="alert error">{error}</div>}
      {items.length === 0 && !busy && <div className="muted">Проектов нет.</div>}

      {items.map((p) => <ProjectCard key={p.id} project={p} />)}

      <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
        <button className="secondary" disabled={offset === 0 || busy}
          onClick={() => { const o = Math.max(0, offset - limit); setOffset(o); setTimeout(load, 0); }}>
          ← Назад
        </button>
        <span className="muted">Показано {offset + 1}–{Math.min(offset + limit, total)} из {total}</span>
        <button className="secondary" disabled={offset + limit >= total || busy}
          onClick={() => { setOffset(offset + limit); setTimeout(load, 0); }}>
          Вперёд →
        </button>
      </div>
    </div>
  );
}
