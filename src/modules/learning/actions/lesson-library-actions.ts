"use server";

import { and, asc, count, desc, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuth, UnauthenticatedError } from "@/core/auth/require-auth";
import { logServerError } from "@/core/lib/logger";
import { fail, ok, type ActionResult } from "@/core/types/result";
import { withUserDb } from "@/db/client";
import { courses, subtitleCues, videos } from "../db/schema";
import type { LessonWithCues } from "./lesson-reference-actions";

export interface LessonSummaryItem {
  id: string;
  title: string;
  courseTitle: string;
  cueCount: number;
  updatedAt: string;
}

const lessonIdSchema = z.string().uuid("Mã bài học không hợp lệ.");

export async function listSavedLessons(): Promise<ActionResult<LessonSummaryItem[]>> {
  let userId = "unauthenticated";
  try {
    ({ userId } = await requireAuth());
    const items = await withUserDb(userId, async (tx) => {
      const rows = await tx
        .select({
          id: videos.id,
          title: videos.title,
          courseTitle: courses.title,
          updatedAt: videos.updatedAt,
          cueCount: count(subtitleCues.id),
        })
        .from(videos)
        .innerJoin(courses, eq(videos.courseId, courses.id))
        .leftJoin(subtitleCues, eq(subtitleCues.videoId, videos.id))
        .where(and(eq(videos.userId, userId), isNull(videos.deletedAt), isNull(courses.deletedAt)))
        .groupBy(videos.id, courses.title)
        .orderBy(desc(videos.createdAt));

      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        courseTitle: row.courseTitle,
        cueCount: Number(row.cueCount),
        updatedAt: row.updatedAt.toISOString(),
      }));
    });
    return ok(items);
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    logServerError("Learning", "listSavedLessons", userId, error);
    return fail("INTERNAL_ERROR", "Không thể tải danh sách bài học.");
  }
}

export async function loadLessonById(lessonId: string): Promise<ActionResult<LessonWithCues | null>> {
  const parsed = lessonIdSchema.safeParse(lessonId);
  if (!parsed.success) return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "ID không hợp lệ.");

  let userId = "unauthenticated";
  try {
    ({ userId } = await requireAuth());
    const result = await withUserDb(userId, async (tx) => {
      const [row] = await tx
        .select({
          lesson: videos,
          courseTitle: courses.title,
        })
        .from(videos)
        .innerJoin(courses, eq(videos.courseId, courses.id))
        .where(and(eq(videos.id, parsed.data), eq(videos.userId, userId),
          isNull(videos.deletedAt), isNull(courses.deletedAt)))
        .limit(1);
      if (!row) return null;

      const cues = await tx
        .select()
        .from(subtitleCues)
        .where(eq(subtitleCues.videoId, row.lesson.id))
        .orderBy(asc(subtitleCues.startMs));

      return { lesson: row.lesson, courseTitle: row.courseTitle, cues };
    });
    return ok(result);
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    logServerError("Learning", "loadLessonById", userId, error);
    return fail("INTERNAL_ERROR", "Không thể tải nội dung bài học.");
  }
}

export async function softDeleteLesson(lessonId: string): Promise<ActionResult<{ deletedId: string }>> {
  const parsed = lessonIdSchema.safeParse(lessonId);
  if (!parsed.success) return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "ID không hợp lệ.");

  let userId = "unauthenticated";
  try {
    ({ userId } = await requireAuth());
    const deleted = await withUserDb(userId, async (tx) => {
      const [row] = await tx
        .update(videos)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(videos.id, parsed.data), eq(videos.userId, userId), isNull(videos.deletedAt)))
        .returning({ id: videos.id });
      return row ?? null;
    });

    if (!deleted) return fail("NOT_FOUND", "Không tìm thấy bài học hoặc bạn không có quyền xóa.");
    revalidatePath("/learning");
    revalidatePath("/");
    return ok({ deletedId: deleted.id });
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    logServerError("Learning", "softDeleteLesson", userId, error);
    return fail("INTERNAL_ERROR", "Không thể xóa bài học.");
  }
}
