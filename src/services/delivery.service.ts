import { pool } from '../db/pool.js';

export interface DeliveryAttempt {
  id: string;
  event_id: string;
  endpoint_id: string;
  status: string;
  attempt_number: number;
  next_retry_at: Date | null;
  response_code: number | null;
  response_body: string | null;
  attempted_at: Date | null;
  created_at: Date;
}

export async function getDeliveriesByEventId(eventId: string): Promise<DeliveryAttempt[]> {
  const result = await pool.query(
    `SELECT * FROM delivery_attempts WHERE event_id = $1 ORDER BY attempt_number ASC, created_at ASC`,
    [eventId],
  );
  return result.rows;
}

export async function getDeliveriesByEndpointId(endpointId: string): Promise<DeliveryAttempt[]> {
  const result = await pool.query(
    `SELECT * FROM delivery_attempts WHERE endpoint_id = $1 ORDER BY created_at DESC LIMIT 100`,
    [endpointId],
  );
  return result.rows;
}
