import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../config/env";
import * as schema from "./schema";

// connection string
export const client = postgres(env.DATABASE_URL, {
  max: env.NODE_ENV === "production" ? 20 : 5,
  connect_timeout: 5,
});

export const db = drizzle(client, { schema });

/**
 * Utility to verify database connection health gracefully.
 */
export async function checkDbConnection(): Promise<{
  connected: boolean;
  error?: string;
}> {
  try {
    await client`SELECT 1`;
    return { connected: true };
  } catch (err) {
    return {
      connected: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
