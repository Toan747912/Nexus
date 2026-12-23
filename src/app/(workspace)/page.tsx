import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { signOutAction } from "@/core/auth/auth-actions";
import { getOptionalAuth } from "@/core/auth/require-auth";
import { getLearningOverview, LearningOverviewCard } from "@/modules/learning";

export const metadata: Metadata = { title: "Tổng quan — Nexus" };

function OverviewSkeleton() {
  return (
    <div role="status" aria-label="Đang tải tổng quan" className="mx-auto max-w-5xl animate-pulse space-y-5">
      <div className="h-9 w-64 rounded-lg bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((index) => <div key={index} className="h-28 rounded-2xl border bg-card/60" />)}
      </div>
      <div className="h-40 rounded-3xl bg-indigo-100" />
    </div>
  );
}

async function OverviewContent() {
  await connection();
  const user = await getOptionalAuth();
  if (!user) redirect("/login");
  const result = await getLearningOverview();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">Không gian của bạn</p>
          <h1 className="mt-1 truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Xin chào, <span className="inline-block max-w-[18ch] truncate align-bottom">
              {user.email?.split("@")[0] ?? "bạn"}
            </span>
          </h1>
          <p className="mt-2 text-sm text-slate-600">Tiếp tục học từ nơi bạn đã dừng lại.</p>
        </div>
        <form action={signOutAction}>
          <button type="submit"
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
            Đăng xuất
          </button>
        </form>
      </div>
      {result.success ? <LearningOverviewCard data={result.data} /> : (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {result.message}
        </p>
      )}
    </div>
  );
}

export default function HomePage() {
  return <Suspense fallback={<OverviewSkeleton />}><OverviewContent /></Suspense>;
}
