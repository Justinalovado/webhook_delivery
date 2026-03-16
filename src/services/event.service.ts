import { pool } from '../db/pool.js';

export interface Event {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  received_at: Date;
}

export async function ingestEvent(type: string, payload: Record<string, unknown>): Promise<Event> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert the event
    const eventResult = await client.query(
      `INSERT INTO events (type, payload) VALUES ($1, $2) RETURNING *`,
      [type, JSON.stringify(payload)],
    );
    const event: Event = eventResult.rows[0];

    // Find matching endpoints
    const endpointResult = await client.query(
      `SELECT id FROM endpoints WHERE $1 = ANY(event_types)`,
      [type],
    );

    // Create a delivery_attempt for each matching endpoint
    for (const row of endpointResult.rows) {
      await client.query(
        `INSERT INTO delivery_attempts (event_id, endpoint_id, status, attempt_number, next_retry_at)
         VALUES ($1, $2, 'pending', 1, NOW())`,
        [event.id, row.id],
      );
    }

    await client.query('COMMIT');
    return event;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
