import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/core/components/ui/button";

export const metadata: Metadata = { title: "Học tập" };

export default function LearningPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Module 01</p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Học tập</h1>
      <p className="max-w-2xl text-muted-foreground">Nền tảng dữ liệu cho khóa học, video, phụ đề và từ vựng đã sẵn sàng. Giao diện quản lý nội dung sẽ được phát triển ở giai đoạn tiếp theo.</p>
      <Button render={<Link href="/" />} variant="outline" size="lg">Về tổng quan</Button>
    </div>
  );
}
