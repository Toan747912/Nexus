"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/components/ui/button";
import { softDeleteLesson, type LessonSummaryItem } from "../actions/lesson-library-actions";

interface Props {
  items: LessonSummaryItem[];
  activeLessonId: string | null;
  status: "loading" | "error" | "ready";
  loadError: string | null;
  isBusy: boolean;
  onRetry: () => void;
  onSelect: (id: string) => void;
  onDeleted: (id: string) => void;
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
}

function LibraryRow({ item, active, disabled, deleting, onSelect, onDelete }: {
  item: LessonSummaryItem; active: boolean; disabled: boolean; deleting: boolean;
  onSelect: (id: string) => void; onDelete: (id: string) => void;
}) {
  return (
    <li className={`flex flex-col gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${active
      ? "border-indigo-300 bg-indigo-50/70" : "border-slate-200/80 bg-slate-50/50"}`}>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="break-words text-base font-semibold leading-snug text-slate-900">{item.title}</p>
        <p className="text-sm text-slate-600">
          {item.courseTitle} · {item.cueCount} đoạn · {formatDate(item.updatedAt)}
        </p>
      </div>
      <div className="flex items-center gap-2 sm:shrink-0">
        <Button type="button" size="sm" variant={active ? "secondary" : "outline"}
          onClick={() => onSelect(item.id)} disabled={active || disabled}
          className="min-h-11 flex-1 sm:flex-none">
          {active ? "Đang học" : "Mở bài"}
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled}
          onClick={() => onDelete(item.id)}
          className="min-h-11 flex-1 text-rose-600 hover:bg-rose-50 hover:text-rose-700 sm:flex-none">
          {deleting ? "Đang xóa..." : "Xóa"}
        </Button>
      </div>
    </li>
  );
}

export function LessonLibraryDrawer(props: Props) {
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete(id: string) {
    setDeleteError(null);
    setDeletingId(id);
    startTransition(async () => {
      try {
        const result = await softDeleteLesson(id);
        if (!result.success) return setDeleteError(result.message);
        props.onDeleted(result.data.deletedId);
      } catch {
        setDeleteError("Không thể xóa bài học. Hãy thử lại.");
      } finally {
        setDeletingId(null);
      }
    });
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
        Danh sách bài học & phiên bản ({props.items.length})
      </p>
      {props.status === "loading" && <p role="status" className="text-sm text-slate-500">Đang tải thư viện...</p>}
      {props.status === "error" && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-rose-700">
        <span>{props.loadError}</span>
        <Button type="button" size="sm" variant="outline" onClick={props.onRetry}>Thử lại</Button>
      </div>}
      {props.status === "ready" && <>
        {props.loadError && <p role="alert" className="text-sm text-rose-700">{props.loadError}</p>}
        {deleteError && <p role="alert" className="text-sm text-rose-700">{deleteError}</p>}
        {props.items.length === 0 ? <p className="text-sm text-slate-500">Chưa có bài học nào được lưu.</p> : (
          <ul className="space-y-2">{props.items.map((item) => (
            <LibraryRow key={item.id} item={item} active={item.id === props.activeLessonId}
              disabled={isPending || props.isBusy} deleting={deletingId === item.id}
              onSelect={props.onSelect} onDelete={handleDelete} />
          ))}</ul>
        )}
      </>}
    </div>
  );
}
