import Link from "next/link";
import { ArrowUpRight, BookOpen, Layers3 } from "lucide-react";

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">LifeOS / Nexus</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Không gian phát triển của bạn</h1>
        <p className="max-w-2xl text-muted-foreground">Một nền tảng cho việc học hôm nay và các module cuộc sống trong tương lai.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/learning" className="group rounded-2xl border bg-card p-6 shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <BookOpen aria-hidden="true" className="mb-8 size-8 text-primary" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Học tập</h2>
            <ArrowUpRight aria-hidden="true" className="size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">Khóa học, video, phụ đề và từ vựng sẽ được quản lý tại đây.</p>
        </Link>
        <section className="rounded-2xl border border-dashed bg-muted/30 p-6">
          <Layers3 aria-hidden="true" className="mb-8 size-8 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Sẵn sàng mở rộng</h2>
          <p className="mt-2 text-sm text-muted-foreground">Các module Công việc và Tài chính sẽ được thêm khi có yêu cầu.</p>
        </section>
      </div>
    </div>
  );
}
