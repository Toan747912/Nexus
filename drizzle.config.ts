import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  ...(process.env.MIGRATION_DATABASE_URL ? { dbCredentials: { url: process.env.MIGRATION_DATABASE_URL } } : {}),
});
