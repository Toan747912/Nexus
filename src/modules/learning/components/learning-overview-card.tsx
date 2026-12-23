import Link from "next/link";
import type { LearningOverviewData } from "../actions/overview-actions";

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <p className="text-sm font-semibold uppercase tracking-wider text-slate-600">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-600">{hint}</p>
    </div>
  );
}

function RecentLessonPanel({ lesson }: { lesson: NonNullable<LearningOverviewData["recentLesson"]> }) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-white shadow-lg shadow-indigo-700/15 sm:flex-row sm:items-center sm:p-7">
      <div className="min-w-0 space-y-1.5">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-100">Tiếp tục bài học gần đây</p>
        <h2 className="truncate text-xl font-semibold sm:text-2xl">{lesson.title}</h2>
        <p className="text-sm text-indigo-100">{lesson.courseTitle} · {lesson.cueCount} đoạn nguồn</p>
      </div>
      <Link href="/learning" prefetch
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-white px-5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
        Vào học ngay →
      </Link>
    </div>
  );
}

function EmptyLessonPanel() {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-dashed border-indigo-200 bg-indigo-50/50 p-6 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-lg font-semibold text-indigo-950">Bắt đầu buổi học đầu tiên của bạn</h2>
        <p className="mt-1 text-sm text-slate-600">
          Nạp bài học mẫu hoặc tải file phụ đề .srt/.vtt để Giảng viên AI dạy hai lớp.
        </p>
      </div>
      <Link href="/learning" prefetch
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
        Mở Không gian học tập →
      </Link>
    </div>
  );
}

export function LearningOverviewCard({ data }: { data: LearningOverviewData }) {
  return (
    <div className="space-y-6">
      {data.recentLesson
        ? <RecentLessonPanel lesson={data.recentLesson} />
        : <EmptyLessonPanel />}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Bài học đã lưu" value={String(data.totalLessons)}
          hint="Phiên bản bài học & phụ đề" />
        <StatCard label="Lần nộp hiểu bài" value={String(data.totalGradedAnswers)}
          hint="Đã chấm & lưu tiến độ" />
        <StatCard label="Điểm gần nhất"
          value={data.latestScore !== null ? `${data.latestScore}/100` : "—"}
          hint={data.latestScore !== null ? "Từ câu hỏi kiểm tra AI" : "Chưa có bài chấm"} />
      </div>
    </div>
  );
}
