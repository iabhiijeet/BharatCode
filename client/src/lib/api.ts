import axios from 'axios';

// Vite proxies /api to the Express server, so the JWT cookie stays same-origin.
export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
});

interface ErrorPayload {
  message?: string;
  details?: Record<string, unknown>;
}

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data as ErrorPayload | undefined;
    const details = payload?.details ? ` — ${JSON.stringify(payload.details)}` : '';
    return `${payload?.message ?? error.message}${details}`;
  }
  return error instanceof Error ? error.message : 'Something went wrong';
}
