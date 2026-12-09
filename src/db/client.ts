import "server-only";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

export type AppDb = ReturnType<typeof createDb>["db"];
export type UserTx = Parameters<Parameters<AppDb["transaction"]>[0]>[0];

/**
 * Chạy truy vấn dưới quyền RLS của một userId cụ thể.
 * Mọi thao tác đọc/ghi của người dùng đều phải đi qua hàm này.
 */
export async function withUserDb<T>(
  userId: string,
  callback: (tx: UserTx) => Promise<T>
): Promise<T> {
  if (!UUID_REGEX.test(userId)) {
    throw new Error("Invalid userId format for RLS context");
  }

  const { db, close } = createDb();
  try {
    return await db.transaction(async (tx) => {
      // Kẹp thẻ căn cước (claims.sub) vào transaction hiện tại cho Supabase auth.uid()
      await tx.execute(
        sql`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: "authenticated" })}, true)`
      );
      return await callback(tx);
    });
  } finally {
    await close();
  }
}