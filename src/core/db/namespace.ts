import { pgSchema } from "drizzle-orm/pg-core";

// Keep application tables outside Supabase's API-exposed public schema.
export const nexus = pgSchema("nexus");
