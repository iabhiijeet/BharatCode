import express from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { checkAdmin } from '../middlewares/check.middleware.js';
import {
  createProblem,
  getAllProblems,
  updateProblem,
  getProblemById,
  deleteProblem,
} from '../controllers/problem.controllers.js';

const problemRoute = express.Router();

problemRoute.post('/create-problem', authMiddleware, checkAdmin, createProblem);
problemRoute.get('/all-problems', authMiddleware, getAllProblems);
problemRoute.get('/problem/:id', authMiddleware, getProblemById);
problemRoute.put('/update-problem/:id', authMiddleware, checkAdmin, updateProblem);
problemRoute.delete('/delete-problem/:id', authMiddleware, checkAdmin, deleteProblem);

export default problemRoute;
