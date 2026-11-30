export const LANGUAGES = [
  { value: 'PYTHON', label: 'Python', id: 71 },
  { value: 'CPP', label: 'C++', id: 54 },
  { value: 'JAVA', label: 'Java', id: 62 },
  { value: 'JAVASCRIPT', label: 'JavaScript', id: 63 },
  { value: 'C', label: 'C', id: 50 },
] as const;

export type Language = (typeof LANGUAGES)[number]['value'];

export function languageLabel(id: number): string {
  return LANGUAGES.find((language) => language.id === id)?.label ?? `Language ${id}`;
}

export function languageId(value: string): number | undefined {
  return LANGUAGES.find((language) => language.value === value)?.id;
}

export function defaultSnippet(value: Language): string {
  const snippets: Record<Language, string> = {
    PYTHON: 'def solve():\n    # Read input and print the answer\n    pass\n\n\nsolve()\n',
    CPP: '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Read input and print the answer\n    return 0;\n}\n',
    JAVA: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Read input and print the answer\n    }\n}\n',
    JAVASCRIPT: "const input = require('fs').readFileSync(0, 'utf8').trim();\n\nconsole.log(input);\n",
    C: '#include <stdio.h>\n\nint main() {\n    /* Read input and print the answer */\n    return 0;\n}\n',
  };
  return snippets[value];
}

export function initialSnippets(): Record<string, string> {
  return Object.fromEntries(LANGUAGES.map((language) => [language.value, defaultSnippet(language.value)]));
}

export function initialReferenceSolutions(): Record<string, string> {
  return Object.fromEntries(LANGUAGES.map((language) => [language.value, '']));
}
