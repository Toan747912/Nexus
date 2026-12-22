"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/components/ui/button";
import {
  saveLessonReference,
  type LessonWithCues,
} from "../actions/lesson-reference-actions";
import {
  SAP_SAMPLE_LESSON,
  splitTextIntoSegments,
} from "../lib/segment-lesson";
import { formatMs, isSubtitleContent, parseSrtOrVtt } from "../lib/parse-subtitles";
import { loadCachedTutorGuide } from "../actions/tutor-actions";
import { AiTutorBoard } from "./ai-tutor-board";
import { LessonLibraryDrawer } from "./lesson-library-drawer";
import { SyncedVideoPlayer } from "./synced-video-player";
import { useLessonLibrary } from "./use-lesson-library";
import type { TutorLessonGuide } from "../lib/ai-tutor-client";

interface EditorProps {
  rawText: string;
  error: string | null;
  isPending: boolean;
  onChangeText: (value: string) => void;
  onFileError: (message: string) => void;
  onSave: () => void;
}

function LessonSourceDrawer(props: EditorProps) {
  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    try {
      props.onChangeText(await file.text());
    } catch {
      props.onFileError("Không đọc được file phụ đề. Hãy thử chọn lại file.");
    }
  }

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="lesson-source-text" className="text-sm font-medium">
          Nội dung gốc tiếng Anh (dán thêm transcript nếu có)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input type="file" accept=".srt,.vtt,.txt" aria-label="Chọn file phụ đề"
            disabled={props.isPending} onChange={(event) => void handleFileUpload(event.target.files?.[0])}
            className="max-w-48 text-xs file:mr-2 file:min-h-11 file:rounded-lg file:border file:border-input file:bg-background file:px-3 file:font-medium" />
          <Button type="button" size="sm" onClick={props.onSave} disabled={props.isPending}>
            {props.isPending ? "Đang lưu..." : "Lưu bài học vào DB"}
          </Button>
        </div>
      </div>
      <textarea
        id="lesson-source-text"
        rows={4}
        value={props.rawText}
        onChange={(e) => props.onChangeText(e.target.value)}
        className="mt-2.5 w-full rounded-xl border bg-background p-3 text-base leading-relaxed outline-none focus:border-primary"
      />
      {props.error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {props.error}
        </p>
      )}
    </div>
  );

}

function LessonCueTimeline({ cues }: { cues: LessonWithCues["cues"] }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <p className="mb-2 text-sm font-medium">Mốc thời gian nội dung gốc</p>
      <ol className="max-h-52 space-y-2 overflow-y-auto text-sm">
        {cues.map((cue) => (
          <li key={cue.id} className="flex gap-3">
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
              {formatMs(cue.startMs)}–{formatMs(cue.endMs)}
            </span>
            <span>{cue.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LessonHeader({ lessonData, showSource, showLibrary, onToggleSource, onToggleLibrary }: {
  lessonData: LessonWithCues | null;
  showSource: boolean;
  showLibrary: boolean;
  onToggleSource: () => void;
  onToggleLibrary: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">
          {lessonData?.courseTitle ?? SAP_SAMPLE_LESSON.courseTitle}
        </p>
        <h2 className="truncate text-base font-semibold sm:text-lg">
          {lessonData?.lesson.title ?? SAP_SAMPLE_LESSON.lessonTitle}
        </h2>
      </div>
      <div className="flex items-center gap-2">
        {lessonData && (
          <span className="hidden rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary sm:inline-block">
            {lessonData.cues.length} đoạn
          </span>
        )}
        <Button type="button" variant="outline" size="sm" onClick={onToggleLibrary}>
          {showLibrary ? "Ẩn thư viện" : "Thư viện"}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onToggleSource}>
          {showSource ? "Ẩn nguồn bài học" : "Nguồn bài học"}
        </Button>
      </div>
    </div>
  );
}

function useLessonReference(initialLesson: LessonWithCues | null) {
  const [lessonData, setLessonData] = useState(initialLesson);
  const [showSource, setShowSource] = useState(!initialLesson);
  const [rawText, setRawText] = useState(SAP_SAMPLE_LESSON.rawText);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSaveSample() {
    setError(null);
    const segments = isSubtitleContent(rawText)
      ? parseSrtOrVtt(rawText, "en")
      : splitTextIntoSegments(rawText, "en");
    if (segments.length === 0) {
      setError("Không đọc được đoạn nội dung hoặc mốc thời gian hợp lệ.");
      return;
    }
    startTransition(async () => {
      const res = await saveLessonReference({
        courseTitle: SAP_SAMPLE_LESSON.courseTitle,
        courseUrl: SAP_SAMPLE_LESSON.courseUrl,
        lessonTitle: SAP_SAMPLE_LESSON.lessonTitle,
        lessonUrl: SAP_SAMPLE_LESSON.lessonUrl,
        segments,
      });
      if (!res.success) return setError(res.message);
      setLessonData(res.data);
      setShowSource(false);
    });
  }

  return { lessonData, setLessonData, showSource, setShowSource, rawText, setRawText,
    error, setError, isPending, handleSaveSample };
}

function LessonWorkspace({ lesson, userId, guide }: {
  lesson: LessonWithCues; userId: string; guide: TutorLessonGuide | null;
}) {
  return <>
    <LessonCueTimeline cues={lesson.cues} />
    <SyncedVideoPlayer key={lesson.lesson.id} cues={lesson.cues} />
    <AiTutorBoard key={lesson.lesson.id} userId={userId}
      lessonId={lesson.lesson.id} initialGuide={guide} />
  </>;
}

function useSelectedLesson(
  lessonData: LessonWithCues | null,
  initialLesson: LessonWithCues | null,
  initialGuide: TutorLessonGuide | null,
  setLessonData: (lesson: LessonWithCues | null) => void,
  setShowSource: (show: boolean) => void
) {
  const [selectedGuide, setSelectedGuide] = useState<{
    lessonId: string; guide: TutorLessonGuide | null;
  } | null>(null);

  async function select(lesson: LessonWithCues) {
    const lessonId = lesson.lesson.id;
    const cached = await loadCachedTutorGuide({ lessonId, supportLevel: "intermediate", allowLatest: true });
    setSelectedGuide({ lessonId, guide: cached.success ? cached.data : null });
    setLessonData(lesson);
    setShowSource(false);
  }

  function deleted(id: string) {
    if (lessonData?.lesson.id !== id) return;
    setLessonData(null);
    setSelectedGuide(null);
    setShowSource(true);
  }

  const guide = selectedGuide?.lessonId === lessonData?.lesson.id && selectedGuide
    ? selectedGuide.guide
    : lessonData?.lesson.id === initialLesson?.lesson.id ? initialGuide : null;
  return { select, deleted, guide };
}

export function LessonReferencePanel({
  userId,
  initialLesson,
  initialGuide = null,
}: {
  userId: string;
  initialLesson: LessonWithCues | null;
  initialGuide?: TutorLessonGuide | null;
}) {
  const { lessonData, setLessonData, showSource, setShowSource, rawText, setRawText,
    error, setError, isPending, handleSaveSample } = useLessonReference(initialLesson);
  const selection = useSelectedLesson(lessonData, initialLesson, initialGuide,
    setLessonData, setShowSource);
  const library = useLessonLibrary(selection.select, selection.deleted);

  return (
    <section className="space-y-4">
      <LessonHeader lessonData={lessonData} showSource={showSource}
        showLibrary={library.showLibrary} onToggleLibrary={library.toggle}
        onToggleSource={() => setShowSource((value) => !value)} />

      {library.showLibrary && <LessonLibraryDrawer items={library.items}
        activeLessonId={lessonData?.lesson.id ?? null} status={library.status}
        loadError={library.error} isBusy={library.isBusy} onRetry={library.reload}
        onSelect={library.select} onDeleted={library.deleted} />}

      {showSource && (
        <LessonSourceDrawer
          rawText={rawText}
          error={error}
          isPending={isPending}
          onChangeText={setRawText}
          onFileError={setError}
          onSave={() => { if (library.showLibrary) library.toggle(); handleSaveSample(); }}
        />
      )}

      {lessonData && <LessonWorkspace key={lessonData.lesson.id} lesson={lessonData}
        userId={userId} guide={selection.guide} />}
    </section>
  );
}
