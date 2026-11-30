import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, Play, Send, Trash2 } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { LANGUAGES, defaultSnippet, type Language } from '../lib/languages';
import type { JudgeResult, Problem, Submission } from '../lib/types';
import { difficultyClass, formatDate, submissionToResult } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { CodeBlock } from '../components/CodeBlock';
import { CodeEditor } from '../components/LazyCodeEditor';
import { ResultPanel } from '../components/ResultPanel';
import { Spinner } from '../components/Spinner';

export function ProblemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [problem, setProblem] = useState<Problem | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<Language>('PYTHON');
  const [codeByLanguage, setCodeByLanguage] = useState<Record<string, string>>({});
  const [runResult, setRunResult] = useState<JudgeResult | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [busy, setBusy] = useState<'run' | 'submit' | null>(null);
  const [actionError, setActionError] = useState('');
  const [showHints, setShowHints] = useState(false);
  const [showEditorial, setShowEditorial] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setLoadError('');

    api
      .get<{ problem: Problem }>(`/problem/problem/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setProblem(data.problem);
        const snippets = { ...Object.fromEntries(LANGUAGES.map((item) => [item.value, defaultSnippet(item.value)])), ...data.problem.codeSnippets };
        setCodeByLanguage(snippets);
        const preferred = LANGUAGES.find((item) => Boolean(data.problem.codeSnippets?.[item.value]));
        if (preferred) setLanguage(preferred.value);
      })
      .catch((err) => {
        if (active) setLoadError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const code = codeByLanguage[language] ?? '';

  const handleLanguageChange = (value: string) => {
    setLanguage(value as Language);
    setRunResult(null);
    setSubmission(null);
    setActionError('');
  };

  const handleRun = async () => {
    if (!problem) return;
    const testCases = problem.examples
      .filter((example) => example.input !== undefined && example.output !== undefined)
      .map((example) => ({ input: example.input, output: example.output }));

    if (testCases.length === 0) {
      setActionError('This problem has no sample cases to run.');
      return;
    }

    setBusy('run');
    setActionError('');
    setSubmission(null);
    try {
      const { data } = await api.post<JudgeResult>('/submission/run', {
        language,
        code,
        testCases,
      });
      setRunResult(data);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const handleSubmit = async () => {
    if (!problem) return;
    setBusy('submit');
    setActionError('');
    setRunResult(null);
    try {
      const { data } = await api.post<{ submission: Submission }>('/submission', {
        problemId: problem.id,
        language,
        code,
      });
      setSubmission(data.submission);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (!problem || !window.confirm(`Delete "${problem.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/problem/delete-problem/${problem.id}`);
      navigate('/');
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  if (loading) return <Spinner label="Loading problem..." />;
  if (loadError || !problem) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-300">
        {loadError || 'Problem not found.'}
        <div className="mt-3">
          <Link to="/" className="text-indigo-400 hover:text-indigo-300">← Back to problems</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/" className="text-xs text-slate-500 hover:text-indigo-400">
            ← All problems
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">{problem.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className={`rounded-full px-2.5 py-1 font-semibold ring-1 ring-inset ${difficultyClass(problem.difficulty)}`}>
              {problem.difficulty}
            </span>
            <span>Updated {formatDate(problem.updatedAt)}</span>
            {problem.tags.map((tag) => (
              <span key={tag} className="rounded bg-slate-800 px-2 py-0.5 text-slate-400">{tag}</span>
            ))}
          </div>
        </div>

        {user?.role === 'ADMIN' && (
          <div className="flex gap-2">
            <Link
              to={`/admin/${problem.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-2 text-xs text-slate-300 transition hover:border-indigo-500 hover:text-white"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-2 text-xs text-slate-300 transition hover:border-rose-500 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-6 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Description</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{problem.description}</p>

            {problem.examples.length > 0 && (
              <div className="mt-6 space-y-3">
                <h3 className="text-sm font-semibold text-slate-200">Examples</h3>
                {problem.examples.map((example, index) => (
                  <div key={index} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <p className="mb-2 text-xs font-semibold text-slate-400">Example {index + 1}</p>
                    <div className="space-y-3">
                      <CodeBlock label="Input" value={example.input} />
                      <CodeBlock label="Output" value={example.output} />
                      {example.explanation && <CodeBlock label="Explanation" value={example.explanation} />}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {problem.constraints && (
              <div className="mt-6">
                <h3 className="mb-2 text-sm font-semibold text-slate-200">Constraints</h3>
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-400">{problem.constraints}</pre>
              </div>
            )}

            {problem.hints && (
              <div className="mt-6 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setShowHints((value) => !value)}
                  className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  {showHints ? 'Hide hints' : 'Show hints'}
                </button>
                {showHints && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">{problem.hints}</p>}
              </div>
            )}

            {problem.editorial && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowEditorial((value) => !value)}
                  className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  {showEditorial ? 'Hide editorial' : 'Show editorial'}
                </button>
                {showEditorial && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-400">{problem.editorial}</p>}
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Language
              </label>
              <select
                value={language}
                onChange={(event) => handleLanguageChange(event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200 outline-none focus:border-indigo-500"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </div>

            <CodeEditor value={code} onChange={(value) => setCodeByLanguage((current) => ({ ...current, [language]: value }))} language={language} />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Run checks the sample cases · Submit grades against hidden cases.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={busy !== null || !code.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" /> {busy === 'run' ? 'Running...' : 'Run'}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={busy !== null || !code.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> {busy === 'submit' ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </div>

            {actionError && (
              <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
                {actionError}
              </p>
            )}
          </div>

          <ResultPanel
            title="Run result"
            result={runResult}
            expectedOutputs={problem.examples.map((example) => example.output)}
          />

          {submission && (
            <div className="space-y-3">
              <ResultPanel title="Submission result" result={submissionToResult(submission)} />
              {submission.errorMessage && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
                  {submission.errorMessage}
                </p>
              )}
              <Link
                to={`/submissions/${submission.id}`}
                className="inline-block text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                View submission details →
              </Link>
            </div>
          )}

          {!submission && (
            <p className="text-xs text-slate-500">
              Tip: submissions are saved to your{' '}
              <Link to="/submissions" className="text-indigo-400 hover:text-indigo-300">history</Link>.
              {' '}Current language: {LANGUAGES.find((item) => item.value === language)?.label}.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
