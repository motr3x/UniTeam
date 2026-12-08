import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) setForm({
      full_name: user.full_name || '', group: user.group || '',
      course: user.course ?? '', direction: user.direction || '',
      skills: user.skills || '', interests: user.interests || '',
      about: user.about || '',
    });
  }, [user]);

  if (!user || !form) return <div className="muted">Загрузка…</div>;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError(''); setOk('');
    try {
      const payload = {};
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'course') {
          if (v !== '' && Number(v) !== user.course) payload.course = Number(v);
        } else if (v !== (user[k] ?? '')) {
          payload[k] = v;
        }
      });
      const updated = await api.updateMe(payload);
      setUser(updated);
      setOk('Сохранено');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="card">
      <h1>Профиль</h1>
      <p className="meta">Email: {user.email} · ID: {user.id}</p>
      {error && <div className="alert error">{error}</div>}
      {ok && <div className="alert success">{ok}</div>}
      <form onSubmit={save}>
        <label>ФИО <input value={form.full_name} onChange={set('full_name')} /></label>
        <div className="grid">
          <label>Группа <input value={form.group} onChange={set('group')} /></label>
          <label>Курс <input type="number" value={form.course} onChange={set('course')} /></label>
        </div>
        <label>Направление <input value={form.direction} onChange={set('direction')} /></label>
        <label>Навыки <input value={form.skills} onChange={set('skills')} /></label>
        <label>Интересы <input value={form.interests} onChange={set('interests')} /></label>
        <label>О себе <textarea value={form.about} onChange={set('about')} /></label>
        <button type="submit" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить'}</button>
      </form>
    </div>
  );
}
