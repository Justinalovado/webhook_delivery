import { pool } from '../db/pool.js';

export interface Endpoint {
  id: string;
  url: string;
  secret: string;
  event_types: string[];
  created_at: Date;
}

export async function createEndpoint(url: string, secret: string, eventTypes: string[]): Promise<Endpoint> {
  const result = await pool.query(
    `INSERT INTO endpoints (url, secret, event_types) VALUES ($1, $2, $3) RETURNING *`,
    [url, secret, eventTypes],
  );
  return result.rows[0];
}

export async function deleteEndpoint(id: string): Promise<boolean> {
  const result = await pool.query('DELETE FROM endpoints WHERE id = $1', [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function listEndpoints(): Promise<Endpoint[]> {
  const result = await pool.query('SELECT * FROM endpoints ORDER BY created_at DESC');
  return result.rows;
}

export async function getEndpoint(id: string): Promise<Endpoint | null> {
  const result = await pool.query('SELECT * FROM endpoints WHERE id = $1', [id]);
  return result.rows[0] ?? null;
}
