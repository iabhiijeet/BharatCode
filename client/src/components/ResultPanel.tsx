import { useState } from 'react';
import { ChevronDown, ChevronUp, Clock3, Cpu, Terminal } from 'lucide-react';
import type { JudgeResult, TestCaseResult } from '../lib/types';
import { CodeBlock } from './CodeBlock';
import { VerdictBadge } from './VerdictBadge';

interface Props {
  title: string;
  result: JudgeResult | null;
  /** Sample-case outputs are known for /run; hidden-case outputs are not. */
  expectedOutputs?: string[];
  error?: string;
}

export function ResultPanel({ title, result, expectedOutputs, error }: Props) {
  const [expanded, setExpanded] = useState(false);
  const failed = result?.testCases.find((testCase) => !testCase.passed) ?? null;
  const expected = failed ? expectedOutputs?.[failed.testCaseIndex] : undefined;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        {result && <VerdictBadge status={result.status} />}
      </div>

      <div className="p-4">
        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        {!error && !result && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Terminal className="h-4 w-4" />
            Run or submit your code to see results here.
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span className="text-slate-300">
                Passed <strong className="text-white">{result.passedCount}</strong> / {result.totalCount} cases
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Clock3 className="h-4 w-4" /> {result.runtime} ms
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Cpu className="h-4 w-4" /> {result.memory ? `${result.memory} KB` : '—'}
              </span>
            </div>

            {failed && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3">
                <p className="text-xs font-semibold text-rose-300">
                  First failure — case {failed.testCaseIndex + 1} ({failed.status.replaceAll('_', ' ')})
                </p>
                <div className="mt-3 space-y-3">
                  <CodeBlock label="Your output" value={failed.stdout} />
                  {expected !== undefined && <CodeBlock label="Expected output" value={expected} />}
                  {failed.stderr && <CodeBlock label="Stderr" value={failed.stderr} />}
                  {failed.compileOutput && <CodeBlock label="Compiler output" value={failed.compileOutput} />}
                  {failed.message && <CodeBlock label="Message" value={failed.message} />}
                </div>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                {expanded ? 'Hide' : 'Show'} all test cases
                {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>

              {expanded && (
                <div className="mt-3 overflow-hidden rounded-lg border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-medium">Case</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Time</th>
                        <th className="px-3 py-2 font-medium">Memory</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {result.testCases.map((testCase: TestCaseResult) => (
                        <tr key={testCase.testCaseIndex} className="text-slate-300">
                          <td className="px-3 py-2">{testCase.testCaseIndex + 1}</td>
                          <td className="px-3 py-2">
                            <span className={testCase.passed ? 'text-emerald-400' : 'text-rose-400'}>
                              {testCase.status.replaceAll('_', ' ')}
                            </span>
                          </td>
                          <td className="px-3 py-2">{testCase.timeMs} ms</td>
                          <td className="px-3 py-2">{testCase.memoryKb} KB</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
