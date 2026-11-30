import { db } from '../libs/db.js';
import { judge } from '../libs/judge0.lib.js';
import {
  ApiError,
  isSubmissionStatus,
  validateCode,
  validateTestCases,
} from '../utils/validate.js';

export function serializeSubmission(submission) {
  const testCases = Array.isArray(submission.testCases) ? submission.testCases : [];
  const failures = testCases.filter((testCase) => !testCase.passed);

  return {
    id: submission.id,
    problemId: submission.problemId,
    languageId: submission.languageId,
    code: submission.code,
    status: submission.status,
    runtime: submission.runtime,
    memory: submission.memory,
    passedCount: testCases.length - failures.length,
    totalCount: testCases.length,
    failedTestCase: failures.length ? failures[0].testCaseIndex + 1 : null,
    testCases,
    errorMessage: submission.errorMessage,
    createdAt: submission.createdAt,
    updatedAt: submission.updatedAt,
  };
}

/** POST /api/v1/submission/run - judge with caller-provided sample cases, not persisted. */
export const runCode = async (req, res) => {
  const { code, languageId } = validateCode(req.body);
  const testCases = validateTestCases(req.body.testCases);

  const result = await judge({ sourceCode: code, languageId, testCases });

  return res.status(200).json({ success: true, ...result });
};

/** POST /api/v1/submission - judge against the stored (hidden) cases and persist the verdict. */
export const submitCode = async (req, res) => {
  const { problemId } = req.body || {};
  if (typeof problemId !== 'string' || !problemId.trim()) {
    throw new ApiError(400, 'problemId is required');
  }

  const { code, languageId } = validateCode(req.body);

  const problem = await db.problem.findUnique({
    where: { id: problemId },
    select: { testCases: true },
  });
  if (!problem) throw new ApiError(404, 'Problem not found');

  const testCases = validateTestCases(problem.testCases);

  const submission = await db.submission.create({
    data: {
      userId: req.user.id,
      problemId,
      code,
      languageId,
      status: 'PENDING',
    },
  });

  try {
    const result = await judge({ sourceCode: code, languageId, testCases });

    const judged = await db.submission.update({
      where: { id: submission.id },
      data: {
        status: result.status,
        runtime: result.runtime,
        memory: result.memory,
        testCases: result.testCases,
      },
    });

    return res.status(201).json({ success: true, submission: serializeSubmission(judged) });
  } catch (error) {
    await db.submission.update({
      where: { id: submission.id },
      data: { status: 'INTERNAL_ERROR', errorMessage: error.message },
    });
    throw error;
  }
};

/** GET /api/v1/submission?problemId=...&status=...&page=1&limit=20 */
export const listSubmissions = async (req, res) => {
  const { problemId, status, page, limit } = req.query;
  const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const currentPage = Math.max(Number(page) || 1, 1);
  const where = { userId: req.user.id };

  if (typeof problemId === 'string' && problemId.trim()) where.problemId = problemId;
  if (status && isSubmissionStatus(status)) where.status = status;

  const [submissions, total] = await Promise.all([
    db.submission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * take,
      take,
    }),
    db.submission.count({ where }),
  ]);

  return res.status(200).json({
    submissions: submissions.map(serializeSubmission),
    total,
    page: currentPage,
    limit: take,
  });
};

/** GET /api/v1/submission/:id */
export const getSubmission = async (req, res) => {
  const submission = await db.submission.findUnique({ where: { id: req.params.id } });

  if (!submission) throw new ApiError(404, 'Submission not found');
  if (submission.userId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'You are not allowed to view this submission');
  }

  return res.status(200).json({ submission: serializeSubmission(submission) });
};
