import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await login(email, password);
      nav('/dashboard');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const seed = async () => {
    try { await api.seed(); alert('Тестовые данные загружены. Пароль: 123456'); }
    catch (e) { alert(e.message); }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Вход в UniTeam</h1>
        {error && <div className="alert error">{error}</div>}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>Пароль
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit" disabled={busy} style={{ width: '100%' }}>
          {busy ? 'Вход…' : 'Войти'}
        </button>
        <p className="muted" style={{ marginTop: 12 }}>
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </p>
        <hr />
        <p className="muted">Тестовые: ivan@ystu.ru / anna@ystu.ru / petr@ystu.ru, пароль 123456</p>
        <button type="button" className="secondary" onClick={seed} style={{ width: '100%' }}>
          Загрузить seed-данные
        </button>
      </form>
    </div>
  );
}
