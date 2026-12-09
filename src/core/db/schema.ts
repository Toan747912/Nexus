import { isNull } from "drizzle-orm";
import { index, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { nexus } from "@/core/db/namespace";

export const users = nexus.table("users", {
  // Set this to the corresponding Supabase auth.users.id when provisioning a profile.
  id: uuid("id").primaryKey(),
  displayName: varchar("display_name", { length: 160 }).notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const tags = nexus.table("tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(),
  color: varchar("color", { length: 32 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("tags_user_name_active_unique").on(table.userId, table.name).where(isNull(table.deletedAt)),
  index("tags_user_active_idx").on(table.userId).where(isNull(table.deletedAt)),
]);
