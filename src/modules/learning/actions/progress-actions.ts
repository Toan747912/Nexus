"use server";

import { createHash } from "node:crypto";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { requireAuth, UnauthenticatedError } from "@/core/auth/require-auth";
import { logServerError } from "@/core/lib/logger";
import { fail, ok, type ActionResult } from "@/core/types/result";
import { withUserDb } from "@/db/client";
import { lessonProgress, subtitleCues, tutorGuideCache, videos } from "../db/schema";
import { tutorGuideSchema } from "../lib/ai-tutor-client";
import { gradeCheckAnswer } from "../lib/grade-check-answer";

const answerSchema = z.object({
  lessonId: z.string().uuid(),
  questionVi: z.string().trim().min(1).max(1000),
  answerText: z.string().trim().min(3).max(2000),
});
const lookupSchema = answerSchema.pick({ lessonId: true, questionVi: true });
type ProgressRow = typeof lessonProgress.$inferSelect;

export interface LessonProgressRecord {
  id: string;
  answerText: string;
  score: number;
  isCorrect: boolean;
  feedbackVi: string;
  evidenceIndices: number[];
  createdAt: string;
}

function toRecord(row: ProgressRow): LessonProgressRecord {
  return {
    id: row.id, answerText: row.answerText, score: row.score,
    isCorrect: row.isCorrect, feedbackVi: row.feedbackVi,
    evidenceIndices: row.evidenceIndices, createdAt: row.createdAt.toISOString(),
  };
}

async function loadSource(userId: string, lessonId: string) {
  return withUserDb(userId, async (tx) => {
    const [lesson] = await tx.select({ title: videos.title }).from(videos)
      .where(and(eq(videos.id, lessonId), eq(videos.userId, userId), isNull(videos.deletedAt)))
      .limit(1);
    if (!lesson) return null;
    const cues = await tx.select({ text: subtitleCues.text }).from(subtitleCues)
      .where(eq(subtitleCues.videoId, lessonId)).orderBy(asc(subtitleCues.startMs));
    return { title: lesson.title, cues };
  });
}

async function loadMatchingGuide(userId: string, questionVi: string, sourceTexts: string[]) {
  const rows = await withUserDb(userId, (tx) => tx
    .select({ guide: tutorGuideCache.guide }).from(tutorGuideCache)
    .where(eq(tutorGuideCache.userId, userId))
    .orderBy(desc(tutorGuideCache.createdAt)).limit(50));
  for (const row of rows) {
    const parsed = tutorGuideSchema.safeParse(row.guide);
    if (parsed.success && parsed.data.checkQuestionVi === questionVi &&
      parsed.data.segments.length === sourceTexts.length &&
      parsed.data.segments.every((segment, index) => segment.enText === sourceTexts[index])) {
      return parsed.data;
    }
  }
  return null;
}

async function saveGradedAnswer(userId: string, input: z.infer<typeof answerSchema>,
  sourceTexts: string[]) {
  const contentHash = createHash("sha256")
    .update(JSON.stringify({ version: 1, ...input, sourceTexts })).digest("hex");
  return withUserDb(userId, async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${contentHash}, 0))`);
    const [cached] = await tx.select().from(lessonProgress)
      .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.contentHash, contentHash)))
      .limit(1);
    if (cached) return cached;
    const grade = await gradeCheckAnswer({
      questionVi: input.questionVi, answerText: input.answerText, sourceTexts,
    });
    const [saved] = await tx.insert(lessonProgress).values({
      userId, videoId: input.lessonId, contentHash,
      questionText: input.questionVi, answerText: input.answerText,
      score: grade.score, isCorrect: grade.score >= 75,
      feedbackVi: grade.feedbackVi, evidenceIndices: grade.evidenceIndices,
    }).returning();
    if (!saved) throw new Error("Could not save lesson progress");
    return saved;
  });
}

export async function getLatestLessonProgress(rawInput: {
  lessonId: string; questionVi: string;
}): Promise<ActionResult<LessonProgressRecord | null>> {
  const parsed = lookupSchema.safeParse(rawInput);
  if (!parsed.success) return fail("VALIDATION_ERROR", "Dữ liệu câu hỏi không hợp lệ.");
  try {
    const { userId } = await requireAuth();
    const [row] = await withUserDb(userId, (tx) => tx.select().from(lessonProgress)
      .where(and(eq(lessonProgress.userId, userId),
        eq(lessonProgress.videoId, parsed.data.lessonId),
        eq(lessonProgress.questionText, parsed.data.questionVi)))
      .orderBy(desc(lessonProgress.createdAt)).limit(1));
    return ok(row ? toRecord(row) : null);
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    return fail("INTERNAL_ERROR", "Không thể tải tiến độ bài học.");
  }
}

export async function submitLessonCheckAnswer(rawInput: {
  lessonId: string; questionVi: string; answerText: string;
}): Promise<ActionResult<LessonProgressRecord>> {
  const parsed = answerSchema.safeParse(rawInput);
  if (!parsed.success) return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
  let userId = "unauthenticated";
  try {
    ({ userId } = await requireAuth());
    const source = await loadSource(userId, parsed.data.lessonId);
    if (!source || source.cues.length === 0) return fail("NOT_FOUND", "Không tìm thấy bài học.");
    const sourceTexts = source.cues.map((cue) => cue.text);
    const guide = await loadMatchingGuide(userId, parsed.data.questionVi, sourceTexts);
    if (!guide) {
      return fail("VALIDATION_ERROR", "Câu hỏi đã thay đổi. Hãy tải lại bài học.");
    }
    const row = await saveGradedAnswer(userId, parsed.data, sourceTexts);
    return ok(toRecord(row));
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    logServerError("Learning", "submitLessonCheckAnswer", userId, error);
    return fail("AI_ERROR", "Chưa thể chấm và lưu câu trả lời. Hãy thử lại.");
  }
}
