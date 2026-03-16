import pLimit from 'p-limit';
import { config } from '../config.js';
import { pool } from '../db/pool.js';
import { executeDelivery, type ClaimedAttempt } from './deliver.js';

let running = false;
let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

export function startPoller(): void {
  running = true;
  console.log(`Worker started (concurrency=${config.WORKER_CONCURRENCY}, poll=${config.WORKER_POLL_INTERVAL_MS}ms)`);
  poll();
}

export function stopPoller(): void {
  running = false;
  if (timeoutHandle) {
    clearTimeout(timeoutHandle);
    timeoutHandle = null;
  }
}

async function poll(): Promise<void> {
  if (!running) return;

  let batchSize = 0;
  try {
    batchSize = await claimAndDeliver();
  } catch (err) {
    console.error('Worker poll error:', err);
  }

  // Adaptive polling: if we got a full batch, poll immediately; otherwise wait
  const delay = batchSize >= config.WORKER_CONCURRENCY ? 0 : config.WORKER_POLL_INTERVAL_MS;
  timeoutHandle = setTimeout(poll, delay);
}

async function claimAndDeliver(): Promise<number> {
  // Claim pending delivery attempts that are due, using SELECT FOR UPDATE SKIP LOCKED
  // for per-endpoint isolation and safe concurrent polling
  const client = await pool.connect();
  let claimed: ClaimedAttempt[];
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `SELECT
        da.id, da.event_id, da.endpoint_id, da.attempt_number,
        e.type AS event_type, e.payload AS event_payload,
        ep.url AS endpoint_url, ep.secret AS endpoint_secret
      FROM delivery_attempts da
      JOIN events e ON e.id = da.event_id
      JOIN endpoints ep ON ep.id = da.endpoint_id
      WHERE da.status = 'pending'
        AND da.next_retry_at <= NOW()
      ORDER BY da.next_retry_at ASC
      LIMIT $1
      FOR UPDATE OF da SKIP LOCKED`,
      [config.WORKER_CONCURRENCY],
    );

    claimed = result.rows;

    if (claimed.length > 0) {
      const ids = claimed.map(r => r.id);
      await client.query(
        `UPDATE delivery_attempts SET status = 'processing' WHERE id = ANY($1)`,
        [ids],
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  if (claimed.length === 0) return 0;

  // Execute deliveries outside the transaction, with concurrency limit
  const limit = pLimit(config.WORKER_CONCURRENCY);
  await Promise.allSettled(
    claimed.map(attempt => limit(() => executeDelivery(attempt))),
  );

  return claimed.length;
}
