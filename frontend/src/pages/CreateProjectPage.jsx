import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function CreateProjectPage() {
  const [form, setForm] = useState({ title: '', description: '', required_roles: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const p = await api.createProject(form);
      nav(`/projects/${p.id}`);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="card">
      <h1>Новый проект</h1>
      {error && <div className="alert error">{error}</div>}
      <form onSubmit={submit}>
        <label>Название *
          <input value={form.title} onChange={set('title')} required />
        </label>
        <label>Описание *
          <textarea value={form.description} onChange={set('description')} required />
        </label>
        <label>Требуемые роли (через запятую) *
          <input value={form.required_roles} onChange={set('required_roles')} placeholder="Python-разработчик, Дизайнер" required />
        </label>
        <button type="submit" disabled={busy}>{busy ? 'Создаём…' : 'Создать'}</button>
      </form>
    </div>
  );
}
