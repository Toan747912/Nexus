import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

export function createDb() {
  // Runtime connection only; the migration credential is never read here.
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required to connect to PostgreSQL");
  const role = new URL(url).username.split(".")[0];
  if (role === "postgres" || role === "supabase_admin" || role === "service_role") {
    throw new Error("Runtime DATABASE_URL must use a restricted database role");
  }
  const client = postgres(url, { prepare: false });
  return { db: drizzle(client, { schema }), close: () => client.end() };
}
