import dotenv from 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';

import authRoutes from './routes/auth.routes.js';
import problemRoute from './routes/problem.route.js';
import submissionRoutes from './routes/submission.routes.js';

const app = express();

app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/problem', problemRoute);
app.use('/api/v1/submission', submissionRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error(error);
  const status = error.status || error.statusCode || 500;
  const response = {
    message: status >= 500 ? 'Internal server error' : error.message,
  };
  if (error.details) response.details = error.details;
  if (process.env.NODE_ENV !== 'production') response.stack = error.stack;

  res.status(status).json(response);
});

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
