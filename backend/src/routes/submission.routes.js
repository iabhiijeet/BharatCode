import express from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import {
  runCode,
  submitCode,
  listSubmissions,
  getSubmission,
} from '../controllers/submission.controller.js';

const submissionRoutes = express.Router();

submissionRoutes.use(authMiddleware);

submissionRoutes.post('/run', runCode);
submissionRoutes.post('/', submitCode);
submissionRoutes.get('/', listSubmissions);
submissionRoutes.get('/:id', getSubmission);

export default submissionRoutes;
