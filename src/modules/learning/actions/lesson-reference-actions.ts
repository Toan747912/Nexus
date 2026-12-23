"use server";

import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAuth, UnauthenticatedError } from "@/core/auth/require-auth";
import { fail, ok, type ActionResult } from "@/core/types/result";
import { withUserDb, type UserTx } from "@/db/client";
import { courses, subtitleCues, videos } from "../db/schema";
import {
  saveLessonReferenceSchema,
  type SaveLessonReferenceInput,
} from "../schemas/lesson-schema";

export interface LessonWithCues {
  lesson: typeof videos.$inferSelect;
  courseTitle: string;
  cues: (typeof subtitleCues.$inferSelect)[];
}

async function ensureOwnerCourse(
  tx: UserTx,
  userId: string,
  title: string,
  sourceUrl?: string
) {
  const [existing] = await tx
    .select()
    .from(courses)
    .where(
      and(
        eq(courses.userId, userId),
        eq(courses.title, title),
        isNull(courses.deletedAt)
      )
    )
    .limit(1);

  if (existing) return existing;

  const [created] = await tx
    .insert(courses)
    .values({ userId, title, sourceUrl: sourceUrl ?? null })
    .returning();
  if (!created) throw new Error("Could not create lesson source course");
  return created;
}

async function findActiveLesson(tx: UserTx, userId: string, courseId: string, title: string, lessonUrl?: string) {
  const [lesson] = await tx
    .select()
    .from(videos)
    .where(
      and(
        eq(videos.userId, userId),
        eq(videos.courseId, courseId),
        eq(videos.title, title),
        lessonUrl ? eq(videos.sourceUrl, lessonUrl) : isNull(videos.sourceUrl),
        isNull(videos.deletedAt)
      )
    )
    .orderBy(desc(videos.position))
    .limit(1);
  return lesson;
}

async function getLessonCues(tx: UserTx, lessonId: string) {
  return tx
    .select()
    .from(subtitleCues)
    .where(eq(subtitleCues.videoId, lessonId))
    .orderBy(asc(subtitleCues.startMs));
}

async function createLessonWithCues(
  tx: UserTx,
  userId: string,
  courseId: string,
  input: SaveLessonReferenceInput,
  position: number
) {
  const [lesson] = await tx
    .insert(videos)
    .values({
      userId,
      courseId,
      title: input.lessonTitle,
      sourceUrl: input.lessonUrl ?? null,
      position,
    })
    .returning();
  if (!lesson) throw new Error("Could not create lesson reference");

  const cues = await tx
    .insert(subtitleCues)
    .values(
      input.segments.map((seg) => ({
        videoId: lesson.id,
        languageCode: seg.languageCode,
        startMs: seg.startMs,
        endMs: seg.endMs,
        text: seg.text,
      }))
    )
    .returning();
  return { lesson, cues };
}

async function saveReferenceInTx(
  tx: UserTx,
  userId: string,
  input: SaveLessonReferenceInput
): Promise<LessonWithCues> {
  const course = await ensureOwnerCourse(tx, userId, input.courseTitle, input.courseUrl);
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${course.id}, 0))`);
  const existing = await findActiveLesson(tx, userId, course.id, input.lessonTitle, input.lessonUrl);
  if (existing) {
    const cues = await getLessonCues(tx, existing.id);
    const unchanged = cues.length === input.segments.length && cues.every((cue, index) => {
      const segment = input.segments[index];
      return cue.startMs === segment?.startMs && cue.endMs === segment.endMs &&
        cue.text === segment.text && cue.languageCode === segment.languageCode;
    });
    if (unchanged) return { lesson: existing, courseTitle: course.title, cues };
  }
  const [latest] = await tx.select({ position: videos.position }).from(videos)
    .where(and(eq(videos.courseId, course.id), eq(videos.userId, userId), isNull(videos.deletedAt)))
    .orderBy(desc(videos.position)).limit(1);
  const { lesson, cues } = await createLessonWithCues(
    tx, userId, course.id, input, (latest?.position ?? -1) + 1
  );
  return { lesson, courseTitle: course.title, cues };
}

export async function saveLessonReference(
  rawInput: SaveLessonReferenceInput
): Promise<ActionResult<LessonWithCues>> {
  const parsed = saveLessonReferenceSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu bài học không hợp lệ."
    );
  }

  try {
    const { userId } = await requireAuth();
    const result = await withUserDb(userId, (tx) => saveReferenceInTx(tx, userId, parsed.data));
    revalidatePath("/learning");
    return ok(result);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return fail(error.code, error.message);
    }
    return fail("INTERNAL_ERROR", "Không thể lưu tham chiếu bài học.");
  }
}

export async function getLatestActiveLesson(): Promise<
  ActionResult<LessonWithCues | null>
> {
  try {
    const { userId } = await requireAuth();
    const data = await withUserDb(userId, async (tx) => {
      const [row] = await tx
        .select({ lesson: videos, courseTitle: courses.title })
        .from(videos)
        .innerJoin(courses, eq(videos.courseId, courses.id))
        .where(
          and(
            eq(videos.userId, userId),
            isNull(videos.deletedAt),
            isNull(courses.deletedAt)
          )
        )
        .orderBy(desc(videos.createdAt))
        .limit(1);

      if (!row) return null;

      const cues = await tx
        .select()
        .from(subtitleCues)
        .where(eq(subtitleCues.videoId, row.lesson.id))
        .orderBy(asc(subtitleCues.startMs));

      return { lesson: row.lesson, courseTitle: row.courseTitle, cues };
    });

    return ok(data);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return fail(error.code, error.message);
    }
    return fail("INTERNAL_ERROR", "Không thể tải bài học.");
  }
}
