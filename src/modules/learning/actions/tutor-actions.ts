"use server";

import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { requireAuth, UnauthenticatedError } from "@/core/auth/require-auth";
import { logServerError } from "@/core/lib/logger";
import { fail, ok, type ActionResult } from "@/core/types/result";
import { withUserDb } from "@/db/client";
import { subtitleCues, videos } from "../db/schema";
import type { PreferredModel, SupportLevel, TutorLessonGuide } from "../lib/ai-tutor-client";
import { getCachedTutorGuide, getOrCreateTutorGuide } from "../lib/tutor-guide-cache";

const teachInputSchema = z.object({
  lessonId: z.string().uuid("Mã bài học không hợp lệ."),
  supportLevel: z.enum(["beginner", "intermediate", "advanced"]),
  preferredModel: z.object({
    provider: z.enum(["gemini", "openai"]),
    modelId: z.string().regex(/^[a-zA-Z0-9._-]{1,120}$/),
  }).optional(),
  allowLatest: z.boolean().optional(),
});

async function loadLessonSource(userId: string, lessonId: string) {
  return withUserDb(userId, async (tx) => {
    const [lesson] = await tx
      .select({ id: videos.id, title: videos.title })
      .from(videos)
      .where(and(eq(videos.id, lessonId), eq(videos.userId, userId), isNull(videos.deletedAt)))
      .limit(1);
    if (!lesson) return null;

    const cues = await tx
      .select({ text: subtitleCues.text })
      .from(subtitleCues)
      .where(eq(subtitleCues.videoId, lesson.id))
      .orderBy(asc(subtitleCues.startMs));
    return { title: lesson.title, cues };
  });
}

export async function teachLessonTwoLayers(rawInput: {
  lessonId: string;
  supportLevel: SupportLevel;
  preferredModel?: PreferredModel;
}): Promise<ActionResult<TutorLessonGuide>> {
  const parsed = teachInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
  }

  let userId = "unauthenticated";
  try {
    ({ userId } = await requireAuth());
    const source = await loadLessonSource(userId, parsed.data.lessonId);
    if (!source || source.cues.length === 0) {
      return fail("NOT_FOUND", "Không tìm thấy bài học hoặc đoạn nguồn đã lưu.");
    }
    const guide = await getOrCreateTutorGuide(
      userId, source.title, source.cues, parsed.data.supportLevel, parsed.data.preferredModel
    );
    return ok(guide);
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    logServerError("Learning", "teachLessonTwoLayers", userId, error);
    if (error instanceof Error && /timeout|network failure/.test(error.message)) {
      return fail("AI_NETWORK_ERROR", "Không kết nối được với dịch vụ AI. Hãy thử lại khi mạng ổn định.");
    }
    return fail("AI_ERROR", "Giảng viên AI chưa sẵn sàng. Kiểm tra cấu hình rồi thử lại.");
  }
}

export async function loadCachedTutorGuide(rawInput: {
  lessonId: string;
  supportLevel: SupportLevel;
  preferredModel?: PreferredModel;
  allowLatest?: boolean;
}): Promise<ActionResult<TutorLessonGuide | null>> {
  const parsed = teachInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.");
  }

  try {
    const { userId } = await requireAuth();
    const source = await loadLessonSource(userId, parsed.data.lessonId);
    if (!source || source.cues.length === 0) return ok(null);
    const cached = await getCachedTutorGuide(
      userId, source.title, source.cues, parsed.data.supportLevel, parsed.data.preferredModel,
      parsed.data.allowLatest
    );
    return ok(cached);
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    return fail("INTERNAL_ERROR", "Không thể đọc bộ nhớ đệm bài giảng.");
  }
}
