import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";

const globalForDatabase = global as unknown as {
  pool: Pool | undefined;
};

const pool =
  globalForDatabase.pool ??
  new Pool({
    connectionString: env.db.url,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.pool = pool;
}

const db = drizzle({ client: pool, schema });

export { pool };
export default db;
