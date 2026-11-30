import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { languageLabel } from '../lib/languages';
import type { Problem, Submission } from '../lib/types';
import { formatDate, submissionToResult } from '../lib/utils';
import { CodeBlock } from '../components/CodeBlock';
import { ResultPanel } from '../components/ResultPanel';
import { Spinner } from '../components/Spinner';
import { VerdictBadge } from '../components/VerdictBadge';

export function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [problemTitle, setProblemTitle] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError('');

    api
      .get<{ submission: Submission }>(`/submission/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setSubmission(data.submission);
        api
          .get<{ problem: Problem }>(`/problem/problem/${data.submission.problemId}`)
          .then(({ data: problemData }) => {
            if (active) setProblemTitle(problemData.problem.title);
          })
          .catch(() => {
            // Keep the submission view usable if the problem was deleted.
          });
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
  }, [id]);

  if (loading) return <Spinner label="Loading submission..." />;
  if (error || !submission) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-300">
        {error || 'Submission not found.'}
        <div className="mt-3">
          <Link to="/submissions" className="text-indigo-400 hover:text-indigo-300">← Back to submissions</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/submissions" className="text-xs text-slate-500 hover:text-indigo-400">
          ← All submissions
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {problemTitle || 'Submission'}
          </h1>
          <VerdictBadge status={submission.status} />
        </div>
        <p className="mt-2 text-sm text-slate-500">
          {languageLabel(submission.languageId)} · {formatDate(submission.createdAt)} · {submission.id}
        </p>
      </div>

      <ResultPanel title="Grading result" result={submissionToResult(submission)} />

      {submission.errorMessage && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {submission.errorMessage}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Submitted code</h2>
        <CodeBlock label={languageLabel(submission.languageId)} value={submission.code} />
      </div>
    </div>
  );
}
