import "server-only";
import { createHash } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { withUserDb } from "@/db/client";
import { tutorGuideCache } from "../db/schema";
import {
  generateTwoLayerGuide,
  tutorGuideSchema,
  type SupportLevel,
  type PreferredModel,
  type TutorLessonGuide,
} from "./ai-tutor-client";

export async function getOrCreateTutorGuide(
  userId: string,
  title: string,
  cues: { text: string }[],
  level: SupportLevel,
  preferredModel?: PreferredModel
): Promise<TutorLessonGuide> {
  const contentHash = createHash("sha256")
    .update(JSON.stringify({ version: 2, title, cues, level, preferredModel }))
    .digest("hex");

  return withUserDb(userId, async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${contentHash}, 0))`);
    const [cached] = await tx
      .select({ guide: tutorGuideCache.guide })
      .from(tutorGuideCache)
      .where(and(eq(tutorGuideCache.userId, userId), eq(tutorGuideCache.contentHash, contentHash)))
      .limit(1);
    if (cached) return tutorGuideSchema.parse(cached.guide);

    const guide = await generateTwoLayerGuide(title, cues, level, preferredModel);
    await tx.insert(tutorGuideCache).values({ userId, contentHash, guide });
    return guide;
  });
}

export async function getCachedTutorGuide(
  userId: string,
  title: string,
  cues: { text: string }[],
  level: SupportLevel,
  preferredModel?: PreferredModel,
  allowLatest = false
): Promise<TutorLessonGuide | null> {
  const contentHash = createHash("sha256")
    .update(JSON.stringify({ version: 2, title, cues, level, preferredModel }))
    .digest("hex");

  return withUserDb(userId, async (tx) => {
    const [cached] = await tx
      .select({ guide: tutorGuideCache.guide })
      .from(tutorGuideCache)
      .where(and(eq(tutorGuideCache.userId, userId), eq(tutorGuideCache.contentHash, contentHash)))
      .limit(1);
    if (cached) return tutorGuideSchema.parse(cached.guide);
    if (!allowLatest) return null;
    const recent = await tx.select({ guide: tutorGuideCache.guide })
      .from(tutorGuideCache)
      .where(eq(tutorGuideCache.userId, userId))
      .orderBy(desc(tutorGuideCache.createdAt))
      .limit(20);
    for (const row of recent) {
      const parsed = tutorGuideSchema.safeParse(row.guide);
      if (parsed.success && parsed.data.segments.length === cues.length &&
        parsed.data.segments.every((segment, index) => segment.enText === cues[index]?.text)) {
        return parsed.data;
      }
    }
    return null;
  });
}
