import { db } from '../libs/db.js';
import { getLanguageId, judge } from '../libs/judge0.lib.js';
import { ApiError, validateTestCases } from '../utils/validate.js';

const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];
const EDITABLE_FIELDS = [
  'title',
  'description',
  'difficulty',
  'tags',
  'examples',
  'constraints',
  'hints',
  'editorial',
  'codeSnippets',
  'testCases',
  'referenceSolutions',
];

/** Never send hidden test cases or reference solutions to the client. */
function serializeProblem(problem) {
  return {
    id: problem.id,
    title: problem.title,
    description: problem.description,
    difficulty: problem.difficulty,
    tags: problem.tags,
    examples: problem.examples,
    constraints: problem.constraints,
    hints: problem.hints,
    editorial: problem.editorial,
    codeSnippets: problem.codeSnippets,
    createdAt: problem.createdAt,
    updatedAt: problem.updatedAt,
  };
}

function requireFields(body, fields) {
  for (const field of fields) {
    if (body[field] === undefined || body[field] === null) {
      throw new ApiError(400, `${field} is required`);
    }
  }
}

/** Runs every reference solution through Judge0 before a problem can be stored. */
async function validateReferenceSolutions(testCases, referenceSolutions) {
  const cases = validateTestCases(testCases);

  if (
    !referenceSolutions ||
    typeof referenceSolutions !== 'object' ||
    Array.isArray(referenceSolutions) ||
    Object.keys(referenceSolutions).length === 0
  ) {
    throw new ApiError(400, 'referenceSolutions must be an object of language -> solution code');
  }

  for (const [language, code] of Object.entries(referenceSolutions)) {
    const languageId = getLanguageId(language);
    if (!languageId) throw new ApiError(400, `Unsupported programming language: ${language}`);
    if (typeof code !== 'string' || !code.trim()) {
      throw new ApiError(400, `Reference solution for ${language} must be a non-empty string`);
    }

    const result = await judge({ sourceCode: code, languageId, testCases: cases });
    if (result.passed) continue;

    const failed = result.testCases.find((testCase) => !testCase.passed);
    const error = new ApiError(
      400,
      `Reference solution failed for ${language} on testcase ${failed.testCaseIndex + 1} (${failed.status})`,
    );
    error.details = {
      language,
      status: failed.status,
      stdout: failed.stdout,
      stderr: failed.stderr,
      compileOutput: failed.compileOutput,
    };
    throw error;
  }

  return cases;
}

export const createProblem = async (req, res) => {
  const body = req.body || {};
  requireFields(body, [
    'title',
    'description',
    'difficulty',
    'testCases',
    'tags',
    'examples',
    'constraints',
    'codeSnippets',
    'referenceSolutions',
  ]);

  if (!DIFFICULTIES.includes(body.difficulty)) {
    throw new ApiError(400, `difficulty must be one of: ${DIFFICULTIES.join(', ')}`);
  }
  if (!Array.isArray(body.tags)) throw new ApiError(400, 'tags must be an array');

  const testCases = await validateReferenceSolutions(body.testCases, body.referenceSolutions);

  const problem = await db.problem.create({
    data: {
      title: body.title,
      description: body.description,
      difficulty: body.difficulty,
      tags: body.tags,
      examples: body.examples,
      constraints: body.constraints,
      hints: body.hints ?? null,
      editorial: body.editorial ?? null,
      codeSnippets: body.codeSnippets,
      testCases,
      referenceSolutions: body.referenceSolutions,
      userId: req.user.id,
    },
  });

  return res.status(201).json({ problem: serializeProblem(problem) });
};

export const getAllProblems = async (req, res) => {
  const { difficulty, search, page, limit } = req.query;
  const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const currentPage = Math.max(Number(page) || 1, 1);
  const where = {};

  if (difficulty) {
    if (!DIFFICULTIES.includes(difficulty)) {
      throw new ApiError(400, `difficulty must be one of: ${DIFFICULTIES.join(', ')}`);
    }
    where.difficulty = difficulty;
  }
  if (typeof search === 'string' && search.trim()) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [problems, total] = await Promise.all([
    db.problem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * take,
      take,
    }),
    db.problem.count({ where }),
  ]);

  return res.status(200).json({
    problems: problems.map(serializeProblem),
    total,
    page: currentPage,
    limit: take,
  });
};

export const getProblemById = async (req, res) => {
  const problem = await db.problem.findUnique({ where: { id: req.params.id } });
  if (!problem) throw new ApiError(404, 'Problem not found');

  return res.status(200).json({ problem: serializeProblem(problem) });
};

export const updateProblem = async (req, res) => {
  const existing = await db.problem.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new ApiError(404, 'Problem not found');

  const body = req.body || {};
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }

  if (data.difficulty !== undefined && !DIFFICULTIES.includes(data.difficulty)) {
    throw new ApiError(400, `difficulty must be one of: ${DIFFICULTIES.join(', ')}`);
  }
  if (data.tags !== undefined && !Array.isArray(data.tags)) {
    throw new ApiError(400, 'tags must be an array');
  }

  if (data.testCases !== undefined || data.referenceSolutions !== undefined) {
    data.testCases = await validateReferenceSolutions(
      data.testCases ?? existing.testCases,
      data.referenceSolutions ?? existing.referenceSolutions,
    );
  }

  const problem = await db.problem.update({ where: { id: req.params.id }, data });
  return res.status(200).json({ problem: serializeProblem(problem) });
};

export const deleteProblem = async (req, res) => {
  const result = await db.problem.deleteMany({ where: { id: req.params.id } });
  if (result.count === 0) throw new ApiError(404, 'Problem not found');

  return res.status(200).json({ success: true, message: 'Problem deleted' });
};
