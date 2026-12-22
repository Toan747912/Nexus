import { isNull, sql } from "drizzle-orm";
import { boolean, check, foreignKey, index, integer, jsonb, text, timestamp, unique, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "@/core/db/schema";
import { nexus } from "@/core/db/namespace";

export const courses = nexus.table("learning_courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 240 }).notNull(),
  description: text("description"),
  sourceUrl: text("source_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  unique("learning_courses_id_user_unique").on(table.id, table.userId),
  index("learning_courses_user_active_idx").on(table.userId).where(isNull(table.deletedAt)),
]);

export const videos = nexus.table("learning_videos", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  courseId: uuid("course_id").notNull(),
  title: varchar("title", { length: 240 }).notNull(),
  sourceUrl: text("source_url"),
  position: integer("position").notNull(),
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  foreignKey({ columns: [table.courseId, table.userId], foreignColumns: [courses.id, courses.userId], name: "learning_videos_course_owner_fk" }).onDelete("cascade"),
  uniqueIndex("learning_videos_course_position_active_unique").on(table.courseId, table.position).where(isNull(table.deletedAt)),
  index("learning_videos_course_user_idx").on(table.courseId, table.userId),
  index("learning_videos_user_active_idx").on(table.userId).where(isNull(table.deletedAt)),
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
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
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
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  index("learning_vocabulary_user_active_idx").on(table.userId).where(isNull(table.deletedAt)),
  index("learning_vocabulary_cue_idx").on(table.sourceCueId),
]);

export const tutorGuideCache = nexus.table("learning_tutor_guide_cache", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  contentHash: varchar("content_hash", { length: 64 }).notNull(),
  guide: jsonb("guide").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("learning_tutor_cache_user_hash_unique").on(table.userId, table.contentHash),
]);

export const lessonProgress = nexus.table("learning_lesson_progress", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  videoId: uuid("video_id").notNull().references(() => videos.id, { onDelete: "cascade" }),
  contentHash: varchar("content_hash", { length: 64 }).notNull(),
  questionText: text("question_text").notNull(),
  answerText: text("answer_text").notNull(),
  isCorrect: boolean("is_correct").notNull(),
  feedbackVi: text("feedback_vi").notNull(),
  evidenceIndices: jsonb("evidence_indices").$type<number[]>().notNull().default([]),
  score: integer("score").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("learning_progress_user_hash_unique").on(table.userId, table.contentHash),
  index("learning_progress_user_video_created_idx").on(table.userId, table.videoId, table.createdAt),
  check("learning_progress_score_range", sql`${table.score} between 0 and 100`),
]);
