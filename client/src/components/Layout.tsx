import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Code2, LogOut, Plus, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
  }`;

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch {
      // Even if the request fails, the local session is already cleared.
      navigate('/login');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <Code2 className="h-5 w-5" />
            </span>
            Bharat<span className="text-indigo-400">Code</span>
          </Link>

          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}>
              Problems
            </NavLink>
            <NavLink to="/submissions" className={navClass}>
              Submissions
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin/new" className={navClass}>
                <span className="inline-flex items-center gap-1">
                  <Plus className="h-4 w-4" /> Create
                </span>
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="hidden items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-300 transition hover:bg-slate-800 sm:flex"
                >
                  <UserRound className="h-4 w-4" />
                  {user.name ?? user.email}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-slate-700 p-2 text-slate-300 transition hover:border-rose-500 hover:text-rose-400"
                  aria-label="Log out"
                  title="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-md px-3 py-2 text-sm text-slate-300 hover:text-white">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-900 py-4 text-center text-xs text-slate-600">
        BharatCode — practice, submit, improve.
      </footer>
    </div>
  );
}
