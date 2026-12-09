import { sql } from "drizzle-orm";
import { check, index, integer, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "@/core/db/schema";
import { nexus } from "@/db/namespace";

export const courses = nexus.table("learning_courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 240 }).notNull(),
  description: text("description"),
  sourceUrl: text("source_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("learning_courses_user_idx").on(table.userId)]);

export const videos = nexus.table("learning_videos", {
  id: uuid("id").primaryKey().defaultRandom(),
  courseId: uuid("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 240 }).notNull(),
  sourceUrl: text("source_url"),
  position: integer("position").notNull(),
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("learning_videos_course_position_unique").on(table.courseId, table.position),
  check("learning_videos_position_nonnegative", sql`${table.position} >= 0`),
  check("learning_videos_duration_nonnegative", sql`${table.durationMs} >= 0`),
]);

export const subtitleCues = nexus.table("learning_subtitle_cues", {
  id: uuid("id").primaryKey().defaultRandom(),
  videoId: uuid("video_id").notNull().references(() => videos.id, { onDelete: "cascade" }),
  languageCode: varchar("language_code", { length: 16 }).notNull(),
  startMs: integer("start_ms").notNull(),
  endMs: integer("end_ms").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("learning_cues_video_lang_start_unique").on(table.videoId, table.languageCode, table.startMs),
  check("learning_cues_time_valid", sql`${table.startMs} >= 0 and ${table.endMs} > ${table.startMs}`),
]);

export const vocabulary = nexus.table("learning_vocabulary", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  term: varchar("term", { length: 240 }).notNull(),
  languageCode: varchar("language_code", { length: 16 }).notNull(),
  meaning: text("meaning"),
  example: text("example"),
  sourceCueId: uuid("source_cue_id").references(() => subtitleCues.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("learning_vocabulary_user_idx").on(table.userId),
  index("learning_vocabulary_cue_idx").on(table.sourceCueId),
]);
