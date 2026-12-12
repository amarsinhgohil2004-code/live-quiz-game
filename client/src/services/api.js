import { normalizeApiBase } from './apiUrl';

const baseUrl = import.meta.env.VITE_API_URL
  ? normalizeApiBase(import.meta.env.VITE_API_URL)
  : '';

export async function createQuiz(data) {
  if (!baseUrl) throw new Error('VITE_API_URL is not configured for this frontend build.');
  const response = await fetch(`${baseUrl}/api/quizzes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not create quiz.');
  return result;
}
