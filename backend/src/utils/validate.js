import { getLanguageId, LANGUAGE_IDS, SUBMISSION_VERDICTS } from '../libs/judge0.lib.js';

const MAX_CODE_LENGTH = Number(process.env.MAX_CODE_LENGTH || 20000);
const MAX_TEST_CASES = Number(process.env.MAX_TEST_CASES || 40);

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function validateCode(body) {
  const { language, code } = body || {};

  if (typeof code !== 'string' || !code.trim()) {
    throw new ApiError(400, 'code is required and must be a non-empty string');
  }
  if (code.length > MAX_CODE_LENGTH) {
    throw new ApiError(400, `code is too large (max ${MAX_CODE_LENGTH} characters)`);
  }

  const languageId = getLanguageId(language);
  if (!languageId) {
    throw new ApiError(
      400,
      `Unsupported language "${language ?? ''}". Supported: ${Object.keys(LANGUAGE_IDS).join(', ')}`,
    );
  }

  return { code, languageId };
}

export function validateTestCases(testCases) {
  if (!Array.isArray(testCases) || testCases.length === 0) {
    throw new ApiError(400, 'testCases must be a non-empty array');
  }
  if (testCases.length > MAX_TEST_CASES) {
    throw new ApiError(400, `too many test cases (max ${MAX_TEST_CASES})`);
  }

  return testCases.map((testCase, index) => {
    if (!testCase || typeof testCase.input !== 'string' || typeof testCase.output !== 'string') {
      throw new ApiError(
        400,
        `testCases[${index}] must be an object with string "input" and "output" fields`,
      );
    }
    return { input: testCase.input, output: testCase.output };
  });
}

export function isSubmissionStatus(status) {
  return SUBMISSION_VERDICTS.includes(status);
}
