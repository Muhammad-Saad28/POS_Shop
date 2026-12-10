import { Pool } from 'pg';

declare global {
  var __shopPosPool: Pool | undefined;
}

export function getPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;

  if (!global.__shopPosPool) {
    const needsSsl =
      connectionString.includes('sslmode=require') ||
      process.env.NODE_ENV === 'production';

    global.__shopPosPool = new Pool({
      connectionString,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
      max: 10,
    });
  }

  return global.__shopPosPool;
}
