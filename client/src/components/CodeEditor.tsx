import { useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import { javascript } from '@codemirror/lang-javascript';
import type { Language } from '../lib/languages';

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: Language;
  height?: string;
}

export function CodeEditor({ value, onChange, language, height = '420px' }: CodeEditorProps) {
  const extensions = useMemo(() => {
    switch (language) {
      case 'PYTHON':
        return [python()];
      case 'JAVA':
        return [java()];
      case 'CPP':
      case 'C':
        return [cpp()];
      case 'JAVASCRIPT':
        return [javascript()];
      default:
        return [];
    }
  }, [language]);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-700 bg-[#0d1117]">
      <CodeMirror
        value={value}
        height={height}
        theme={oneDark}
        extensions={extensions}
        onChange={onChange}
        basicSetup={{ foldGutter: false, highlightActiveLine: true }}
      />
    </div>
  );
}
