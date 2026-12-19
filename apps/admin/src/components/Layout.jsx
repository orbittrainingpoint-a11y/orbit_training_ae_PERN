import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';

const NAV = [
  { to: '/', label: 'Dashboard' },
  { to: '/courses', label: 'Courses' },
  { to: '/trainers', label: 'Trainers' },
  { to: '/blog', label: 'Blog Posts' },
  { to: '/jobs', label: 'Jobs' },
  { to: '/categories', label: 'Categories' },
  { to: '/pages', label: 'Static Pages' },
  { to: '/menu', label: 'Courses Menu' },
  { to: '/redirects', label: 'Redirects' },
  { to: '/leads', label: 'Leads' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/proposals', label: 'Agent Changes' },
  { to: '/media', label: 'Media Library' },
  { to: '/settings', label: 'Settings' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1>Orbit Admin</h1>
        <nav>
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end className={({ isActive }) => (isActive ? 'active' : '')}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="logout" onClick={logout}>Log out ({user?.name})</div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
