import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Save, Trash2 } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import {
  LANGUAGES,
  initialReferenceSolutions,
  initialSnippets,
} from '../lib/languages';
import type { Difficulty, Example, Problem, TestCase } from '../lib/types';
import { normalizeExamples, normalizeSnippets } from '../lib/utils';
import { CodeEditor } from '../components/LazyCodeEditor';
import { Spinner } from '../components/Spinner';
import { TestCaseEditor } from '../components/TestCaseEditor';

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

const fieldClass =
  'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20';

export function AdminProblemFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const editing = Boolean(id);

  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('EASY');
  const [tags, setTags] = useState('');
  const [constraints, setConstraints] = useState('');
  const [hints, setHints] = useState('');
  const [editorial, setEditorial] = useState('');
  const [examples, setExamples] = useState<Example[]>([{ input: '', output: '' }]);
  const [snippets, setSnippets] = useState<Record<string, string>>(initialSnippets());
  const [testCases, setTestCases] = useState<TestCase[]>([{ input: '', output: '' }]);
  const [solutions, setSolutions] = useState<Record<string, string>>(initialReferenceSolutions());

  useEffect(() => {
    if (!id) return;
    let active = true;

    api
      .get<{ problem: Problem }>(`/problem/problem/${id}`)
      .then(({ data }) => {
        if (!active) return;
        const problem = data.problem;
        setTitle(problem.title);
        setDescription(problem.description);
        setDifficulty(problem.difficulty);
        setTags(problem.tags.join(', '));
        setConstraints(problem.constraints);
        setHints(problem.hints ?? '');
        setEditorial(problem.editorial ?? '');
        setExamples(normalizeExamples(problem.examples));
        setSnippets({ ...initialSnippets(), ...normalizeSnippets(problem.codeSnippets) });
        // Hidden cases and solutions are never returned by the API; on edit they
        // stay untouched unless the admin deliberately enters new ones.
        setTestCases([]);
        setSolutions(initialReferenceSolutions());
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

  const updateExample = (index: number, field: keyof Example, value: string) => {
    setExamples((current) =>
      current.map((example, i) => (i === index ? { ...example, [field]: value } : example)),
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

    if (!title.trim() || !description.trim() || !constraints.trim()) {
      setError('Title, description and constraints are required.');
      return;
    }

    const examplesPayload = examples
      .filter((example) => example.input.trim() || example.output.trim())
      .map((example) => ({
        input: example.input,
        output: example.output,
        ...(example.explanation?.trim() ? { explanation: example.explanation } : {}),
      }));

    const snippetsPayload = Object.fromEntries(
      Object.entries(snippets).filter(([, code]) => code.trim()),
    );
    const testCasePayload = testCases.filter((item) => item.input.trim() || item.output.trim());
    const solutionPayload = Object.fromEntries(
      Object.entries(solutions).filter(([, code]) => code.trim()),
    );

    if (!editing && testCasePayload.length === 0) {
      setError('Add at least one hidden test case.');
      return;
    }
    if (!editing && Object.keys(solutionPayload).length === 0) {
      setError('Add at least one reference solution — every one is verified against the cases.');
      return;
    }

    const payload: Record<string, unknown> = {
      title: title.trim(),
      description,
      difficulty,
      tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      examples: examplesPayload,
      constraints,
      codeSnippets: snippetsPayload,
    };
    if (hints.trim()) payload.hints = hints;
    if (editorial.trim()) payload.editorial = editorial;
    if (testCasePayload.length) payload.testCases = testCasePayload;
    if (Object.keys(solutionPayload).length) payload.referenceSolutions = solutionPayload;

    setBusy(true);
    try {
      const { data } = editing
        ? await api.put<{ problem: Problem }>(`/problem/update-problem/${id}`, payload)
        : await api.post<{ problem: Problem }>('/problem/create-problem', payload);
      navigate(`/problems/${data.problem.id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading problem..." />;

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link to="/" className="text-xs text-slate-500 hover:text-indigo-400">
          ← Problems
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
          {editing ? 'Edit problem' : 'Create problem'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Every reference solution is executed against every hidden case before the problem is saved.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <Section title="Basics">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Title</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} className={fieldClass} placeholder="Two Sum" />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Description</span>
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={6} className={fieldClass} placeholder="Explain the problem..." />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Difficulty</span>
            <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)} className={fieldClass}>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Tags (comma separated)</span>
            <input value={tags} onChange={(event) => setTags(event.target.value)} className={fieldClass} placeholder="array, hash table" />
          </label>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Constraints</span>
          <textarea value={constraints} onChange={(event) => setConstraints(event.target.value)} rows={3} className={fieldClass} placeholder="1 <= n <= 10^5" />
        </label>
      </Section>

      <Section title="Examples" subtitle="These are shown to users and used by the Run button.">
        {examples.map((example, index) => (
          <div key={index} className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Example {index + 1}</span>
              <button
                type="button"
                onClick={() => setExamples((current) => current.filter((_, i) => i !== index))}
                className="text-slate-500 hover:text-rose-400"
                aria-label={`Remove example ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label>
                <span className="mb-1 block text-[11px] text-slate-500">Input (stdin)</span>
                <textarea value={example.input} onChange={(event) => updateExample(index, 'input', event.target.value)} rows={3} spellCheck={false} className={fieldClass} />
              </label>
              <label>
                <span className="mb-1 block text-[11px] text-slate-500">Expected output</span>
                <textarea value={example.output} onChange={(event) => updateExample(index, 'output', event.target.value)} rows={3} spellCheck={false} className={fieldClass} />
              </label>
            </div>
            <label className="mt-2 block">
              <span className="mb-1 block text-[11px] text-slate-500">Explanation (optional)</span>
              <input value={example.explanation ?? ''} onChange={(event) => updateExample(index, 'explanation', event.target.value)} className={fieldClass} />
            </label>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setExamples((current) => [...current, { input: '', output: '' }])}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-indigo-500 hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Add example
        </button>
      </Section>

      <Section title="Hints and editorial" subtitle="Optional. Both can be revealed by users on the problem page.">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Hints</span>
          <textarea value={hints} onChange={(event) => setHints(event.target.value)} rows={3} className={fieldClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Editorial</span>
          <textarea value={editorial} onChange={(event) => setEditorial(event.target.value)} rows={5} className={fieldClass} />
        </label>
      </Section>

      <Section title="Starter code" subtitle="Shown in the editor when a user selects that language.">
        <div className="space-y-4">
          {LANGUAGES.map((language) => (
            <div key={language.value}>
              <p className="mb-1.5 text-xs font-semibold text-slate-400">{language.label}</p>
              <CodeEditor
                value={snippets[language.value] ?? ''}
                onChange={(value) => setSnippets((current) => ({ ...current, [language.value]: value }))}
                language={language.value}
                height="150px"
              />
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Hidden test cases"
        subtitle={
          editing
            ? 'Leave empty to keep the existing cases. Entering cases requires matching reference solutions.'
            : 'Never shown to users. Inputs and expected outputs are matched exactly (trailing whitespace ignored).'
        }
      >
        <TestCaseEditor cases={testCases} onChange={setTestCases} label="Hidden cases" />
      </Section>

      <Section
        title="Reference solutions"
        subtitle={
          editing
            ? 'Leave all blank to keep the existing solutions. Fill in the languages you want to update.'
            : 'Provide at least one. Every non-empty solution must pass every hidden case.'
        }
      >
        <div className="space-y-4">
          {LANGUAGES.map((language) => (
            <div key={language.value}>
              <p className="mb-1.5 text-xs font-semibold text-slate-400">{language.label}</p>
              <CodeEditor
                value={solutions[language.value] ?? ''}
                onChange={(value) => setSolutions((current) => ({ ...current, [language.value]: value }))}
                language={language.value}
                height="180px"
              />
            </div>
          ))}
        </div>
      </Section>

      <div className="flex items-center justify-end gap-3 pb-8">
        <Link to="/" className="rounded-lg border border-slate-800 px-4 py-2 text-sm text-slate-300 hover:text-white">
          Cancel
        </Link>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {busy ? (editing ? 'Saving...' : 'Verifying solutions...') : editing ? 'Save changes' : 'Create problem'}
        </button>
      </div>
    </form>
  );
}
