import 'dotenv/config';

export const config = {
  DATABASE_URL: requireEnv('DATABASE_URL'),
  PORT: parseInt(process.env.PORT || '3000', 10),
  API_KEY: requireEnv('API_KEY'),
  WORKER_CONCURRENCY: parseInt(process.env.WORKER_CONCURRENCY || '5', 10),
  WORKER_POLL_INTERVAL_MS: parseInt(process.env.WORKER_POLL_INTERVAL_MS || '1000', 10),
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
