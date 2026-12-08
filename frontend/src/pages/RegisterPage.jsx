import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterPage() {
  const [form, setForm] = useState({
    email: '', password: '', full_name: '', group: '', course: '',
    direction: '', skills: '', interests: '', about: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const { login } = useAuth();

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const payload = { ...form };
      if (payload.course === '') delete payload.course;
      else payload.course = Number(payload.course);
      ['group', 'direction', 'skills', 'interests', 'about'].forEach((k) => {
        if (!payload[k]) delete payload[k];
      });
      await api.register(payload);
      await login(form.email, form.password);
      nav('/dashboard');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Регистрация</h1>
        {error && <div className="alert error">{error}</div>}
        <label>Email *
          <input type="email" value={form.email} onChange={set('email')} required />
        </label>
        <label>Пароль *
          <input type="password" value={form.password} onChange={set('password')} required />
        </label>
        <label>ФИО *
          <input value={form.full_name} onChange={set('full_name')} required />
        </label>
        <div className="grid">
          <label>Группа
            <input value={form.group} onChange={set('group')} />
          </label>
          <label>Курс
            <input type="number" min="1" max="6" value={form.course} onChange={set('course')} />
          </label>
        </div>
        <label>Направление
          <input value={form.direction} onChange={set('direction')} />
        </label>
        <label>Навыки (через запятую)
          <input value={form.skills} onChange={set('skills')} placeholder="Python, SQL, дизайн" />
        </label>
        <label>Интересы
          <input value={form.interests} onChange={set('interests')} placeholder="ML, веб" />
        </label>
        <label>О себе
          <textarea value={form.about} onChange={set('about')} />
        </label>
        <button type="submit" disabled={busy} style={{ width: '100%' }}>
          {busy ? 'Создаём…' : 'Зарегистрироваться'}
        </button>
        <p className="muted" style={{ marginTop: 12 }}>
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>
    </div>
  );
}
