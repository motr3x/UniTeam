import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const doLogout = () => { logout(); nav('/login'); };

  return (
    <nav className="navbar">
      <Link to="/projects" className="brand">UniTeam ЯГТУ</Link>
      <NavLink to="/projects">Проекты</NavLink>
      {user && <NavLink to="/dashboard">Дашборд</NavLink>}
      {user && <NavLink to="/my-applications">Мои отклики</NavLink>}
      {user && <NavLink to="/my-invitations">Приглашения</NavLink>}
      {user && <NavLink to="/projects/new">Создать проект</NavLink>}
      <div className="spacer" />
      {user ? (
        <>
          <NavLink to="/profile">{user.full_name || user.email}</NavLink>
          <button onClick={doLogout} className="small">Выйти</button>
        </>
      ) : (
        <>
          <NavLink to="/login">Вход</NavLink>
          <NavLink to="/register">Регистрация</NavLink>
        </>
      )}
    </nav>
  );
}
