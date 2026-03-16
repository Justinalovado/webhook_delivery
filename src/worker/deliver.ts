import { request } from 'undici';
import { pool } from '../db/pool.js';
import { signPayload } from '../lib/hmac.js';
import { MAX_ATTEMPTS, getRetryDelaySeconds } from './backoff.js';

export interface ClaimedAttempt {
  id: string;
  event_id: string;
  endpoint_id: string;
  attempt_number: number;
  event_type: string;
  event_payload: Record<string, unknown>;
  endpoint_url: string;
  endpoint_secret: string;
}

export async function executeDelivery(attempt: ClaimedAttempt): Promise<void> {
  const body = JSON.stringify({
    event_id: attempt.event_id,
    type: attempt.event_type,
    payload: attempt.event_payload,
  });

  const signature = signPayload(body, attempt.endpoint_secret);

  let responseCode: number | null = null;
  let responseBody: string | null = null;

  try {
    const res = await request(attempt.endpoint_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': signature,
        'X-Event-Id': attempt.event_id,
      },
      body,
      headersTimeout: 10_000,
      bodyTimeout: 10_000,
    });

    responseCode = res.statusCode;
    responseBody = await res.body.text();

    if (responseCode >= 200 && responseCode < 300) {
      // Success
      await pool.query(
        `UPDATE delivery_attempts
         SET status = 'success', response_code = $1, response_body = $2, attempted_at = NOW()
         WHERE id = $3`,
        [responseCode, responseBody.slice(0, 2048), attempt.id],
      );
      return;
    }
  } catch (err) {
    responseBody = err instanceof Error ? err.message : String(err);
  }

  // Failed — mark current attempt and possibly schedule retry
  await markFailedAndRetry(attempt, responseCode, responseBody);
}

async function markFailedAndRetry(
  attempt: ClaimedAttempt,
  responseCode: number | null,
  responseBody: string | null,
): Promise<void> {
  const nextAttemptNumber = attempt.attempt_number + 1;
  const retryDelay = getRetryDelaySeconds(nextAttemptNumber);
  const isDead = nextAttemptNumber > MAX_ATTEMPTS || retryDelay === null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Mark current attempt as failed
    await client.query(
      `UPDATE delivery_attempts
       SET status = $1, response_code = $2, response_body = $3, attempted_at = NOW()
       WHERE id = $4`,
      [isDead ? 'dead' : 'failed', responseCode, responseBody?.slice(0, 2048) ?? null, attempt.id],
    );

    // Create a new row for the next retry attempt
    if (!isDead) {
      await client.query(
        `INSERT INTO delivery_attempts (event_id, endpoint_id, status, attempt_number, next_retry_at)
         VALUES ($1, $2, 'pending', $3, NOW() + INTERVAL '1 second' * $4)`,
        [attempt.event_id, attempt.endpoint_id, nextAttemptNumber, retryDelay],
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
