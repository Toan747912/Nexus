import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getOptionalAuth } from "@/core/auth/require-auth";
import {
  getLatestActiveLesson,
  loadCachedTutorGuide,
  LessonReferencePanel,
} from "@/modules/learning";

export const metadata: Metadata = { title: "Học tập — Giảng viên AI" };

async function LearningContent() {
  await connection();
  const user = await getOptionalAuth();
  if (!user) {
    redirect("/login");
  }

  const result = await getLatestActiveLesson();
  const cached = result.success && result.data
    ? await loadCachedTutorGuide({ lessonId: result.data.lesson.id, supportLevel: "intermediate", allowLatest: true })
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Module 01 · Bản thử Giảng viên AI
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Không gian học tập
        </h1>
      </div>

      {!result.success ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {result.message}
        </p>
      ) : (
        <LessonReferencePanel userId={user.userId} initialLesson={result.data}
          initialGuide={cached?.success ? cached.data : null} />
      )}
    </div>
  );
}

export default function LearningPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-muted-foreground">
          Đang tải không gian học tập...
        </p>
      }
    >
      <LearningContent />
    </Suspense>
  );
}
