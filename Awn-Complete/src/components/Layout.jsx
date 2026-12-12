import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
export default function Layout() {
  const { profile, dashboardPath, logout } = useAuth(); const nav = useNavigate();
  return (<>
    <header className="top"><div className="bar">
      <Link to={dashboardPath} className="brand" aria-label="عون — Dashboard"><Logo /></Link>
      <nav><NavLink to={dashboardPath} end>Dashboard</NavLink>{profile?.role === 'student' && <NavLink to="/student/mentors">Mentors</NavLink>}<NavLink to="/learning">Learning Hub</NavLink></nav>
      <span className="who">{profile?.name} ({profile?.role})</span>
      <button className="ghost" onClick={async () => { await logout(); nav('/login'); }}>Log out</button>
    </div></header>
    <main className="page"><Outlet /></main>
    <footer className="foot"><div className="orn" aria-hidden="true">✦</div><p>عون · Awn — Academic mentoring</p></footer>
  </>);
}
