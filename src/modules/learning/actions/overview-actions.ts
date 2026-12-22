"use server";

import { and, count, desc, eq, isNull } from "drizzle-orm";
import { requireAuth, UnauthenticatedError } from "@/core/auth/require-auth";
import { logServerError } from "@/core/lib/logger";
import { fail, ok, type ActionResult } from "@/core/types/result";
import { withUserDb, type UserTx } from "@/db/client";
import { courses, lessonProgress, subtitleCues, videos } from "../db/schema";

export interface LearningOverviewData {
  totalLessons: number;
  totalGradedAnswers: number;
  latestScore: number | null;
  recentLesson: {
    id: string;
    title: string;
    courseTitle: string;
    cueCount: number;
    updatedAt: string;
  } | null;
}

async function loadRecentLesson(tx: UserTx, userId: string) {
  const [lesson] = await tx.select({
    id: videos.id, title: videos.title, courseTitle: courses.title,
    updatedAt: videos.updatedAt,
  }).from(videos).innerJoin(courses, eq(videos.courseId, courses.id))
    .where(and(eq(videos.userId, userId), isNull(videos.deletedAt),
      isNull(courses.deletedAt)))
    .orderBy(desc(videos.createdAt)).limit(1);
  if (!lesson) return null;

  const [cueCount] = await tx.select({ total: count() }).from(subtitleCues)
    .where(eq(subtitleCues.videoId, lesson.id));
  return { id: lesson.id, title: lesson.title, courseTitle: lesson.courseTitle,
    cueCount: cueCount?.total ?? 0, updatedAt: lesson.updatedAt.toISOString() };
}

async function loadOverviewData(tx: UserTx, userId: string): Promise<LearningOverviewData> {
  const [lessonCount] = await tx.select({ total: count() }).from(videos)
    .where(and(eq(videos.userId, userId), isNull(videos.deletedAt)));
  const [progressCount] = await tx.select({ total: count() }).from(lessonProgress)
    .where(eq(lessonProgress.userId, userId));
  const [latestProgress] = await tx.select({ score: lessonProgress.score })
    .from(lessonProgress).where(eq(lessonProgress.userId, userId))
    .orderBy(desc(lessonProgress.createdAt)).limit(1);

  return {
    totalLessons: lessonCount?.total ?? 0,
    totalGradedAnswers: progressCount?.total ?? 0,
    latestScore: latestProgress?.score ?? null,
    recentLesson: await loadRecentLesson(tx, userId),
  };
}

export async function getLearningOverview(): Promise<ActionResult<LearningOverviewData>> {
  let userId = "unauthenticated";
  try {
    ({ userId } = await requireAuth());
    return ok(await withUserDb(userId, (tx) => loadOverviewData(tx, userId)));
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    logServerError("Learning", "getLearningOverview", userId, error);
    return fail("INTERNAL_ERROR", "Không thể tải dữ liệu tổng quan học tập.");
  }
}
