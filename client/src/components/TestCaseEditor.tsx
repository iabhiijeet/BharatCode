import { Plus, Trash2 } from 'lucide-react';
import type { TestCase } from '../lib/types';

interface Props {
  cases: TestCase[];
  onChange: (cases: TestCase[]) => void;
  label?: string;
}

export function TestCaseEditor({ cases, onChange, label = 'Test cases' }: Props) {
  const update = (index: number, field: keyof TestCase, value: string) => {
    onChange(cases.map((testCase, i) => (i === index ? { ...testCase, [field]: value } : testCase)));
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</label>
        <button
          type="button"
          onClick={() => onChange([...cases, { input: '', output: '' }])}
          className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 transition hover:border-indigo-500 hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Add case
        </button>
      </div>

      <div className="space-y-3">
        {cases.map((testCase, index) => (
          <div key={index} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Case {index + 1}</span>
              <button
                type="button"
                onClick={() => onChange(cases.filter((_, i) => i !== index))}
                className="text-slate-500 transition hover:text-rose-400"
                aria-label={`Remove case ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-500">Input (stdin)</span>
                <textarea
                  value={testCase.input}
                  onChange={(event) => update(index, 'input', event.target.value)}
                  rows={3}
                  spellCheck={false}
                  className="w-full resize-y rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-slate-200 outline-none focus:border-indigo-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-500">Expected output</span>
                <textarea
                  value={testCase.output}
                  onChange={(event) => update(index, 'output', event.target.value)}
                  rows={3}
                  spellCheck={false}
                  className="w-full resize-y rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-slate-200 outline-none focus:border-indigo-500"
                />
              </label>
            </div>
          </div>
        ))}
        {cases.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
            No cases yet. Add one to get started.
          </p>
        )}
      </div>
    </div>
  );
}
