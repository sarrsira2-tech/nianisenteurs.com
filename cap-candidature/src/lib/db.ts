import { Pool, type QueryResultRow } from "pg";

const g = globalThis as unknown as { __capPool?: Pool };

export const pool: Pool =
  g.__capPool ??
  (g.__capPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  }));

export async function q<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  return (await pool.query<T>(text, params)).rows;
}

export async function q1<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  return (await q<T>(text, params))[0] ?? null;
}
