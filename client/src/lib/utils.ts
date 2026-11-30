import type { Difficulty, Example, JudgeResult, Submission, TestCase, Verdict } from './types';

export function submissionToResult(submission: Submission): JudgeResult {
  return {
    status: submission.status,
    passed: submission.totalCount > 0 && submission.passedCount === submission.totalCount,
    passedCount: submission.passedCount,
    totalCount: submission.totalCount,
    failedTestCase: submission.failedTestCase,
    runtime: submission.runtime ?? 0,
    memory: submission.memory ?? 0,
    testCases: submission.testCases ?? [],
  };
}

export function difficultyClass(difficulty: Difficulty): string {
  if (difficulty === 'EASY') return 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/30';
  if (difficulty === 'MEDIUM') return 'bg-amber-500/10 text-amber-400 ring-amber-500/30';
  return 'bg-rose-500/10 text-rose-400 ring-rose-500/30';
}

export function verdictClass(verdict: Verdict): string {
  if (verdict === 'ACCEPTED') return 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/30';
  if (verdict === 'PENDING') return 'bg-slate-500/10 text-slate-400 ring-slate-500/30';
  if (verdict === 'WRONG_ANSWER') return 'bg-rose-500/10 text-rose-400 ring-rose-500/30';
  if (verdict === 'TIME_LIMIT_EXCEEDED' || verdict === 'MEMORY_LIMIT_EXCEEDED') {
    return 'bg-orange-500/10 text-orange-400 ring-orange-500/30';
  }
  return 'bg-fuchsia-500/10 text-fuchsia-400 ring-fuchsia-500/30';
}

export function verdictLabel(verdict: Verdict): string {
  return verdict.replaceAll('_', ' ').toLowerCase().replace(/^./, (char) => char.toUpperCase());
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeExamples(value: unknown): Example[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (isRecord(item) && typeof item.input === 'string' && typeof item.output === 'string') {
      return {
        input: item.input,
        output: item.output,
        explanation: typeof item.explanation === 'string' ? item.explanation : undefined,
      };
    }
    return { input: String(item ?? ''), output: '' };
  });
}

export function normalizeTestCases(value: unknown): TestCase[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .filter((item) => typeof item.input === 'string' && typeof item.output === 'string')
    .map((item) => ({ input: item.input as string, output: item.output as string }));
}

export function normalizeSnippets(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([, code]) => typeof code === 'string'),
  ) as Record<string, string>;
}
