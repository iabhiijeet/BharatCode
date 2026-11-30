import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { languageLabel } from '../lib/languages';
import type { ProblemList, Submission, SubmissionList, Verdict } from '../lib/types';
import { formatDate, shortId, verdictLabel } from '../lib/utils';
import { Spinner } from '../components/Spinner';
import { VerdictBadge } from '../components/VerdictBadge';

const STATUSES: Array<Verdict | 'ALL'> = [
  'ALL',
  'ACCEPTED',
  'WRONG_ANSWER',
  'COMPILATION_ERROR',
  'RUNTIME_ERROR',
  'TIME_LIMIT_EXCEEDED',
  'MEMORY_LIMIT_EXCEEDED',
  'INTERNAL_ERROR',
  'PENDING',
];

export function SubmissionsPage() {
  const [status, setStatus] = useState<Verdict | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<SubmissionList | null>(null);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<ProblemList>('/problem/all-problems?limit=100')
      .then(({ data }) =>
        setTitles(Object.fromEntries(data.problems.map((problem) => [problem.id, problem.title]))),
      )
      .catch(() => {
        // Titles are a nicety; the history itself should still load.
      });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status !== 'ALL') params.set('status', status);

    api
      .get<SubmissionList>(`/submission?${params.toString()}`)
      .then(({ data }) => {
        if (active) setData(data);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [status, page]);

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.limit ?? 20)));
  const submissions: Submission[] = data?.submissions ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Submissions</h1>
        <p className="mt-1 text-sm text-slate-400">Every solution you have graded.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2 text-sm text-slate-400">
          Verdict
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as Verdict | 'ALL');
              setPage(1);
            }}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
          >
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {item === 'ALL' ? 'All' : verdictLabel(item)}
              </option>
            ))}
          </select>
        </label>
        <span className="text-sm text-slate-500">{data?.total ?? 0} total</span>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading && !data ? (
        <Spinner label="Loading submissions..." />
      ) : submissions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-500">
          No submissions yet. Solve a problem to see your history here.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Problem</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Language</th>
                <th className="px-4 py-3 font-medium">Verdict</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Cases</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Runtime</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {submissions.map((submission) => (
                <tr key={submission.id} className="transition hover:bg-slate-900/60">
                  <td className="px-4 py-3">
                    <Link
                      to={`/submissions/${submission.id}`}
                      className="font-medium text-slate-100 hover:text-indigo-400"
                    >
                      {titles[submission.problemId] ?? shortId(submission.problemId)}
                    </Link>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-600">{shortId(submission.id)}</p>
                  </td>
                  <td className="hidden px-4 py-3 text-slate-400 sm:table-cell">
                    {languageLabel(submission.languageId)}
                  </td>
                  <td className="px-4 py-3">
                    <VerdictBadge status={submission.status} />
                  </td>
                  <td className="hidden px-4 py-3 text-slate-400 md:table-cell">
                    {submission.passedCount} / {submission.totalCount}
                  </td>
                  <td className="hidden px-4 py-3 text-slate-400 lg:table-cell">
                    {submission.runtime === null ? '—' : `${submission.runtime} ms`}
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-slate-500 lg:table-cell">
                    {formatDate(submission.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-3 py-1.5 transition hover:border-indigo-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-3 py-1.5 transition hover:border-indigo-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
