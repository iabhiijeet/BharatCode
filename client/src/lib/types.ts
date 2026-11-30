export type Role = 'ADMIN' | 'USER';

export interface User {
  // id/image are present on /auth/check but omitted from login/register payloads.
  id?: string;
  name: string | null;
  email: string;
  image?: string | null;
  role: Role;
}

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type Verdict =
  | 'PENDING'
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'COMPILATION_ERROR'
  | 'RUNTIME_ERROR'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'INTERNAL_ERROR';

export interface Example {
  input: string;
  output: string;
  explanation?: string;
}

export interface TestCase {
  input: string;
  output: string;
}

export interface Problem {
  id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  tags: string[];
  examples: Example[];
  constraints: string;
  hints: string | null;
  editorial: string | null;
  codeSnippets: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface TestCaseResult {
  testCaseIndex: number;
  status: Verdict;
  passed: boolean;
  stdout: string;
  stderr: string;
  compileOutput: string;
  message: string | null;
  timeMs: number;
  memoryKb: number;
}

export interface JudgeResult {
  status: Verdict;
  passed: boolean;
  passedCount: number;
  totalCount: number;
  failedTestCase: number | null;
  runtime: number;
  memory: number;
  testCases: TestCaseResult[];
}

export interface Submission {
  id: string;
  problemId: string;
  languageId: number;
  code: string;
  status: Verdict;
  runtime: number | null;
  memory: number | null;
  passedCount: number;
  totalCount: number;
  failedTestCase: number | null;
  testCases: TestCaseResult[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Paginated {
  total: number;
  page: number;
  limit: number;
}

export interface ProblemList extends Paginated {
  problems: Problem[];
}

export interface SubmissionList extends Paginated {
  submissions: Submission[];
}

export interface ProblemInput {
  title: string;
  description: string;
  difficulty: Difficulty;
  tags: string[];
  examples: Example[];
  constraints: string;
  hints?: string;
  editorial?: string;
  codeSnippets: Record<string, string>;
  testCases: TestCase[];
  referenceSolutions: Record<string, string>;
}
