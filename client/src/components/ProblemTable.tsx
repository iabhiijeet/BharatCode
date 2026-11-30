import { Link } from 'react-router-dom';
import type { Problem } from '../lib/types';
import { difficultyClass, formatDate } from '../lib/utils';

export function ProblemTable({ problems }: { problems: Problem[] }) {
  if (problems.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-500">
        No problems found. Try a different filter.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 font-medium">Problem</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Difficulty</th>
            <th className="hidden px-4 py-3 font-medium lg:table-cell">Tags</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Added</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {problems.map((problem) => (
            <tr key={problem.id} className="transition hover:bg-slate-900/60">
              <td className="px-4 py-3">
                <Link
                  to={`/problems/${problem.id}`}
                  className="font-medium text-slate-100 hover:text-indigo-400"
                >
                  {problem.title}
                </Link>
              </td>
              <td className="hidden px-4 py-3 sm:table-cell">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${difficultyClass(problem.difficulty)}`}
                >
                  {problem.difficulty.charAt(0) + problem.difficulty.slice(1).toLowerCase()}
                </span>
              </td>
              <td className="hidden px-4 py-3 lg:table-cell">
                <div className="flex flex-wrap gap-1.5">
                  {problem.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </td>
              <td className="hidden px-4 py-3 text-xs text-slate-500 md:table-cell">
                {formatDate(problem.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
