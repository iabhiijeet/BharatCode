import axios from 'axios';

/**
 * Judge0 client.
 *
 * Low level:  submitBatch(), pollingBatch()
 * High level: judge() - runs every test case, compares output and returns one verdict.
 *
 * Judge0 language ids depend on the Judge0 version you run. These are the ids of
 * judge0/judge0 CE; change them here (and in codeSnippets) if your image differs.
 */
const BASE_URL = (process.env.JUDGE0_API_URL || 'http://localhost:2358').replace(/\/+$/, '');
const AUTHN_HEADER = process.env.JUDGE0_AUTHN_HEADER || 'X-Auth-Token';
const AUTHN_TOKEN = process.env.JUDGE0_AUTHN_TOKEN || '';
const RAPIDAPI_KEY = process.env.JUDGE0_API_KEY || '';

export const LANGUAGE_IDS = Object.freeze({
  C: 50,
  CPP: 54,
  JAVA: 62,
  JAVASCRIPT: 63,
  PYTHON: 71,
});

const LANGUAGE_ALIASES = Object.freeze({
  'C++': 'CPP',
  JS: 'JAVASCRIPT',
  NODE: 'JAVASCRIPT',
  NODEJS: 'JAVASCRIPT',
  PY: 'PYTHON',
  PYTHON3: 'PYTHON',
});

// Prisma SubmissionStatus values. Judge0 status ids are mapped to these.
export const SUBMISSION_VERDICTS = Object.freeze([
  'PENDING',
  'ACCEPTED',
  'WRONG_ANSWER',
  'COMPILATION_ERROR',
  'RUNTIME_ERROR',
  'TIME_LIMIT_EXCEEDED',
  'MEMORY_LIMIT_EXCEEDED',
  'INTERNAL_ERROR',
]);

const STATUS_MAP = Object.freeze({
  3: 'ACCEPTED',
  4: 'WRONG_ANSWER',
  5: 'TIME_LIMIT_EXCEEDED',
  6: 'COMPILATION_ERROR',
  7: 'RUNTIME_ERROR',
  8: 'RUNTIME_ERROR',
  9: 'RUNTIME_ERROR',
  10: 'RUNTIME_ERROR',
  11: 'RUNTIME_ERROR',
  12: 'RUNTIME_ERROR',
  13: 'INTERNAL_ERROR',
  14: 'INTERNAL_ERROR',
});

const IN_PROGRESS_IDS = new Set([1, 2]); // In Queue, Processing

export function getLanguageId(language) {
  if (typeof language !== 'string' || !language.trim()) return undefined;
  const upper = language.trim().toUpperCase();
  return LANGUAGE_IDS[LANGUAGE_ALIASES[upper] || upper];
}

function requestHeaders() {
  const headers = { 'Content-Type': 'application/json' };

  // Hosted Judge0 on RapidAPI.
  if (RAPIDAPI_KEY) {
    let host = 'judge0-ce.p.rapidapi.com';
    try {
      host = new URL(BASE_URL).host;
    } catch {
      // Keep the default host if JUDGE0_API_URL is not a valid URL.
    }
    headers['X-RapidAPI-Key'] = RAPIDAPI_KEY;
    headers['X-RapidAPI-Host'] = host;
  }

  // Self-hosted Judge0 with AUTHN_TOKEN enabled.
  if (AUTHN_TOKEN) headers[AUTHN_HEADER] = AUTHN_TOKEN;

  return headers;
}

const encode = (value) => Buffer.from(String(value ?? ''), 'utf8').toString('base64');
const decode = (value) => (value ? Buffer.from(value, 'base64').toString('utf8') : '');

function runtimeLimits() {
  return {
    cpu_time_limit: Number(process.env.JUDGE0_CPU_TIME_LIMIT || 2),
    wall_time_limit: Number(process.env.JUDGE0_WALL_TIME_LIMIT || 5),
    memory_limit: Number(process.env.JUDGE0_MEMORY_LIMIT || 128000),
  };
}

async function judgeRequest(method, path, { params, data } = {}) {
  try {
    const response = await axios({
      method,
      url: `${BASE_URL}${path}`,
      params,
      data,
      headers: requestHeaders(),
      timeout: 20000,
    });
    return response.data;
  } catch (error) {
    const detail = error.response?.data ?? error.message;
    throw new Error(`Judge0 request failed (${method} ${path}): ${JSON.stringify(detail)}`);
  }
}

/** Creates a batch of submissions and returns their tokens. */
export async function submitBatch(submissions) {
  const response = await judgeRequest('POST', '/submissions/batch', {
    params: { base64_encoded: true },
    data: { submissions },
  });

  if (!Array.isArray(response) || response.some((item) => !item?.token)) {
    throw new Error('Unexpected response from Judge0 /submissions/batch');
  }

  return response.map((item) => item.token);
}

/** Polls a batch until every submission is finished (or the deadline passes). */
export async function pollingBatch(tokens, options = {}) {
  if (!Array.isArray(tokens) || tokens.length === 0) return [];

  const intervalMs = Number(options.intervalMs ?? process.env.JUDGE0_POLL_INTERVAL_MS ?? 700);
  const timeoutMs = Number(options.timeoutMs ?? process.env.JUDGE0_POLL_TIMEOUT_MS ?? 90000);
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const response = await judgeRequest('GET', '/submissions/batch', {
      params: { tokens: tokens.join(','), base64_encoded: true },
    });

    const submissions = response?.submissions;
    const isComplete =
      Array.isArray(submissions) &&
      submissions.length === tokens.length &&
      submissions.every((result) => !IN_PROGRESS_IDS.has(result.status?.id));

    if (isComplete) return submissions;

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error(`Judge0 polling timed out after ${timeoutMs}ms`);
}

// Judge0 compares strictly. Ignore trailing whitespace / CRLF differences
// because most problem setters do not want those to fail a solution.
function normalizeOutput(value) {
  return String(value ?? '').replace(/\r\n/g, '\n').trimEnd();
}

function normalizeResult(result, index, expectedOutput) {
  const statusId = result.status?.id ?? 13;
  const stdout = decode(result.stdout);
  const passed =
    statusId === 3 ||
    (statusId === 4 && normalizeOutput(stdout) === normalizeOutput(expectedOutput));

  return {
    testCaseIndex: index,
    status: passed ? 'ACCEPTED' : STATUS_MAP[statusId] || 'INTERNAL_ERROR',
    passed,
    stdout,
    stderr: decode(result.stderr),
    compileOutput: decode(result.compile_output),
    message: decode(result.message),
    // Judge0 reports time in seconds and memory in kilobytes.
    timeMs: Math.round(Number(result.time || 0) * 1000),
    memoryKb: Number(result.memory || 0),
  };
}

/**
 * Runs a solution against all test cases and returns a single verdict.
 * Test cases are executed in small batches so large problems stay within
 * Judge0's MAX_SUBMISSION_BATCH_SIZE (20 by default).
 */
export async function judge({ sourceCode, languageId, testCases }) {
  if (!Object.values(LANGUAGE_IDS).includes(Number(languageId))) {
    throw new Error(`Unsupported Judge0 language id: ${languageId}`);
  }
  if (!Array.isArray(testCases) || testCases.length === 0) {
    throw new Error('At least one test case is required');
  }

  const batchSize = Math.max(1, Math.min(20, Number(process.env.JUDGE0_BATCH_SIZE || 10)));
  const results = [];

  for (let start = 0; start < testCases.length; start += batchSize) {
    const chunk = testCases.slice(start, start + batchSize);
    const submissions = chunk.map((testCase) => ({
      language_id: languageId,
      source_code: encode(sourceCode),
      stdin: encode(testCase.input),
      expected_output: encode(testCase.output),
      ...runtimeLimits(),
    }));

    const tokens = await submitBatch(submissions);
    const judged = await pollingBatch(tokens);

    results.push(
      ...judged.map((result, offset) =>
        normalizeResult(result, start + offset, chunk[offset].output),
      ),
    );
  }

  const failures = results.filter((result) => !result.passed);
  const firstFailure = failures[0];

  return {
    status: firstFailure ? firstFailure.status : 'ACCEPTED',
    passed: failures.length === 0,
    passedCount: results.length - failures.length,
    totalCount: results.length,
    failedTestCase: firstFailure ? firstFailure.testCaseIndex + 1 : null,
    runtime: results.reduce((max, result) => Math.max(max, result.timeMs), 0),
    memory: results.reduce((max, result) => Math.max(max, result.memoryKb), 0),
    testCases: results,
  };
}
