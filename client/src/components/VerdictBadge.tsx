import type { Verdict } from '../lib/types';
import { verdictClass, verdictLabel } from '../lib/utils';

export function VerdictBadge({ status }: { status: Verdict }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${verdictClass(status)}`}
    >
      {verdictLabel(status)}
    </span>
  );
}
