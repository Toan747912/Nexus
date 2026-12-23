"use client";

import { Button } from "@/core/components/ui/button";
import type { LessonDraftForm } from "./use-lesson-draft";

interface Props {
  draft: LessonDraftForm;
  error: string | null;
  isPending: boolean;
  onChange: (patch: Partial<LessonDraftForm>) => void;
  onFileError: (message: string) => void;
  onReset: () => void;
  onFillSample: () => void;
  onSave: () => void;
}

function MetadataFields({ draft, onChange }: Pick<Props, "draft" | "onChange">) {
  const inputClass = "w-full min-h-11 rounded-xl border bg-background px-3 text-base outline-none focus:border-primary";
  return <div className="grid gap-3 sm:grid-cols-2">
    <div className="space-y-1">
      <label htmlFor="course-title-input" className="text-sm font-medium">Tên khóa học *</label>
      <input id="course-title-input" value={draft.courseTitle} required maxLength={240}
        onChange={(event) => onChange({ courseTitle: event.target.value })}
        placeholder="Ví dụ: Tiếng Anh giao tiếp" className={inputClass} />
    </div>
    <div className="space-y-1">
      <label htmlFor="lesson-title-input" className="text-sm font-medium">Tên bài học *</label>
      <input id="lesson-title-input" value={draft.lessonTitle} required maxLength={240}
        onChange={(event) => onChange({ lessonTitle: event.target.value })}
        placeholder="Ví dụ: Bài 1 — Giới thiệu" className={inputClass} />
    </div>
    <div className="space-y-1 sm:col-span-2">
      <label htmlFor="lesson-url-input" className="text-sm font-medium">Link nguồn (tùy chọn)</label>
      <input id="lesson-url-input" type="url" value={draft.lessonUrl}
        onChange={(event) => onChange({ lessonUrl: event.target.value })}
        placeholder="https://..." className={inputClass} />
    </div>
  </div>;
}

function SourceField(props: Pick<Props, "draft" | "onChange" | "onFileError" | "isPending">) {
  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    try {
      const rawText = await file.text();
      const lessonTitle = props.draft.lessonTitle.trim() || file.name.replace(/\.(srt|vtt|txt)$/i, "");
      props.onChange({ rawText, lessonTitle });
    } catch {
      props.onFileError("Không đọc được file. Hãy thử chọn lại file.");
    }
  }

  return <div className="space-y-1.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor="lesson-source-text" className="text-sm font-medium">Nội dung tiếng Anh hoặc phụ đề *</label>
      <input type="file" accept=".srt,.vtt,.txt" aria-label="Tải file phụ đề hoặc văn bản"
        disabled={props.isPending} onChange={(event) => void handleFileUpload(event.target.files?.[0])}
        className="max-w-48 text-xs file:mr-2 file:min-h-11 file:rounded-lg file:border file:border-input file:bg-background file:px-3" />
    </div>
    <textarea id="lesson-source-text" rows={5} value={props.draft.rawText}
      onChange={(event) => props.onChange({ rawText: event.target.value })}
      placeholder="Dán văn bản hoặc nội dung .srt / .vtt vào đây"
      className="w-full rounded-xl border bg-background p-3 text-base leading-relaxed outline-none focus:border-primary" />
  </div>;
}

export function LessonSourceDrawer(props: Props) {
  return <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm font-semibold">Tạo bài học</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" size="sm" className="min-h-11" disabled={props.isPending} onClick={props.onFillSample}>Dùng mẫu SAP</Button>
        <Button type="button" variant="outline" size="sm" className="min-h-11" disabled={props.isPending} onClick={props.onReset}>Làm mới</Button>
        <Button type="button" size="sm" className="min-h-11" disabled={props.isPending} onClick={props.onSave}>
          {props.isPending ? "Đang lưu..." : "Lưu bài học vào DB"}
        </Button>
      </div>
    </div>
    <MetadataFields draft={props.draft} onChange={props.onChange} />
    <SourceField draft={props.draft} onChange={props.onChange}
      onFileError={props.onFileError} isPending={props.isPending} />
    {props.error && <p role="alert" className="text-sm text-destructive">{props.error}</p>}
  </div>;
}
