import { buildApp } from './server.js';
import { config } from './config.js';
import { runMigrations } from './db/migrate.js';
import { pool } from './db/pool.js';
import { startPoller, stopPoller } from './worker/poller.js';

async function main() {
  await runMigrations();

  const app = buildApp();
  await app.listen({ port: config.PORT, host: '0.0.0.0' });

  startPoller();

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down...`);
    stopPoller();
    await app.close();
    await pool.end();
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
