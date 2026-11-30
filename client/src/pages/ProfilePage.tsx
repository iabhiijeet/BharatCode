import { Link } from 'react-router-dom';
import { ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Profile</h1>
        <p className="mt-1 text-sm text-slate-400">Your account details.</p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30">
            <UserRound className="h-7 w-7" />
          </div>
          <div>
            <p className="text-lg font-semibold text-white">{user?.name ?? 'BharatCode user'}</p>
            <p className="text-sm text-slate-400">{user?.email}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-slate-800 pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Role</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm text-slate-200">
              {user?.role === 'ADMIN' && <ShieldCheck className="h-4 w-4 text-indigo-400" />}
              {user?.role ?? 'USER'}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Member since</dt>
            <dd className="mt-1 text-sm text-slate-200">—</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 text-sm text-slate-400">
        Want to see your grading history?{' '}
        <Link to="/submissions" className="font-medium text-indigo-400 hover:text-indigo-300">
          View submissions →
        </Link>
      </div>
    </div>
  );
}
