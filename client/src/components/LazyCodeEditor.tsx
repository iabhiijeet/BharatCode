import { lazy, Suspense } from 'react';
import type { CodeEditorProps } from './CodeEditor';

const Editor = lazy(() =>
  import('./CodeEditor').then((module) => ({ default: module.CodeEditor })),
);

/** Keeps the heavy CodeMirror bundle out of the login and problem-list pages. */
export function CodeEditor(props: CodeEditorProps) {
  return (
    <Suspense
      fallback={
        <div
          className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-950 text-xs text-slate-500"
          style={{ height: props.height ?? '420px' }}
        >
          Loading editor...
        </div>
      }
    >
      <Editor {...props} />
    </Suspense>
  );
}
