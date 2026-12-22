import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const frontendOrigins = (process.env.FRONTEND_ORIGIN || defaultOrigins.join(','))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const port = Number(process.env.PORT || 5000);
const jwtSecret = process.env.JWT_SECRET;
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || '';
const geminiModel = process.env.GEMINI_MODEL?.trim() || '';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters.');
}

export const env = Object.freeze({
  port,
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendOrigins,
  jwtSecret,
  jwtExpiresIn,
  geminiApiKey,
  geminiModel,
});
