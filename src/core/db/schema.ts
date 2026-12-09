import { index, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { nexus } from "@/db/namespace";

export const users = nexus.table("users", {
  // Set this to the corresponding Supabase auth.users.id when provisioning a profile.
  id: uuid("id").primaryKey(),
  displayName: varchar("display_name", { length: 160 }).notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tags = nexus.table("tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(),
  color: varchar("color", { length: 32 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("tags_user_name_unique").on(table.userId, table.name),
  index("tags_user_idx").on(table.userId),
]);
