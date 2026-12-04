import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

const isRealEnvVal = (val: string | undefined, placeholder: string): boolean =>
  Boolean(val && val.trim() && val.trim() !== placeholder);

export const isSqlConfigured = (): boolean =>
  isRealEnvVal(process.env.SQL_HOST, 'MY_SQL_HOST') &&
  isRealEnvVal(process.env.SQL_USER, 'MY_SQL_USER') &&
  isRealEnvVal(process.env.SQL_DB_NAME, 'MY_SQL_DB_NAME');

export const createPool = (): Pool => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

function createMockDb(): NodePgDatabase<typeof schema> {
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d: any) => d?.data ?? {},
    update: async (d: any) => d?.data ?? {},
    delete: async () => ({}),
  };
  return new Proxy({} as any, {
    get: (_, prop) =>
      prop === 'query' ? new Proxy({}, { get: () => noOp }) : async () => [],
  });
}

let db: NodePgDatabase<typeof schema>;
if (isSqlConfigured()) {
  try {
    const pool = createPool();
    db = drizzle(pool, { schema });
  } catch {
    console.warn('[AI Studio] Database not connected — using mock');
    db = createMockDb();
  }
} else {
  console.warn('[AI Studio] Database not configured — using local JSON fallback');
  db = createMockDb();
}

export { db };
