import type { ReactNode } from 'react';
import { createHashRouter, NavLink, Outlet, RouterProvider } from 'react-router-dom';
import rssbLogo from './assets/rssb-logo.jpg';
import { useAuth } from './auth';
import { AuthProvider } from './AuthProvider';
import { ApplicationPage } from './pages/ApplicationPage';
import { Dashboard } from './pages/Dashboard';
import { LoginPage } from './pages/LoginPage';
import { PrintPage } from './pages/PrintPage';
import { SettingsPage } from './pages/SettingsPage';
import { UsersPage } from './pages/UsersPage';

function Layout() {
  const { user, isAdmin, logout } = useAuth();
  if (user === undefined) return <p className="container">Loading...</p>;
  if (!user) return <LoginPage />;
  return (
    <>
      <header className="topbar no-print">
        <NavLink to="/" className="brand">
          <img className="brand-logo" src={rssbLogo} alt="RSSB" />
          <span>New Sewadar Registration</span>
        </NavLink>
        <nav>
          <NavLink to="/" end>Applications</NavLink>
          {isAdmin && <NavLink to="/users">Users</NavLink>}
          {isAdmin && <NavLink to="/settings">Settings</NavLink>}
          <span className="user-chip" title={`Signed in as ${user.username} (${user.role})`}>
            {user.displayName}
            <small>{user.role}</small>
          </span>
          <button className="link-btn" onClick={logout}>Logout</button>
        </nav>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}

function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <p className="banner err">Only admins can access this page.</p>;
}

// Hash routing works on any static host and inside a Capacitor (Android) shell.
const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Dashboard /> },
      { path: '/application/:id', element: <ApplicationPage /> },
      { path: '/application/:id/print', element: <PrintPage /> },
      { path: '/users', element: <AdminOnly><UsersPage /></AdminOnly> },
      { path: '/settings', element: <AdminOnly><SettingsPage /></AdminOnly> },
    ],
  },
]);

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
