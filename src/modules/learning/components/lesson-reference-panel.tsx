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
import { LessonSourceDrawer } from "./lesson-source-drawer";
import { LessonLibraryDrawer } from "./lesson-library-drawer";
import { SyncedVideoPlayer } from "./synced-video-player";
import { useLessonLibrary } from "./use-lesson-library";
import type { TutorLessonGuide } from "../lib/ai-tutor-client";
import { useLessonDraft } from "./use-lesson-draft";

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
        <p className="truncate text-sm text-slate-600">
          {lessonData?.courseTitle ?? "Chưa chọn bài học"}
        </p>
        <h2 className="truncate text-base font-semibold sm:text-lg">
          {lessonData?.lesson.title ?? "Tạo bài học đầu tiên của bạn"}
        </h2>
      </div>
      <div className="flex items-center gap-2">
        {lessonData && (
          <span className="hidden rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary sm:inline-block">
            {lessonData.cues.length} đoạn
          </span>
        )}
        <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={onToggleLibrary}>
          {showLibrary ? "Ẩn thư viện" : "Thư viện"}
        </Button>
        <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={onToggleSource}>
          {showSource ? "Ẩn form" : "+ Tạo bài mới"}
        </Button>
      </div>
    </div>
  );
}

function useLessonReference(initialLesson: LessonWithCues | null, userId: string) {
  const [lessonData, setLessonData] = useState(initialLesson);
  const [showSource, setShowSource] = useState(!initialLesson);
  const { draft, update, replace, clear } = useLessonDraft(userId);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSaveLesson() {
    setError(null);
    const courseTitle = draft.courseTitle.trim();
    const lessonTitle = draft.lessonTitle.trim();
    const lessonUrl = draft.lessonUrl.trim() || undefined;
    if (!courseTitle || !lessonTitle) {
      setError("Vui lòng nhập tên khóa học và tên bài học.");
      return;
    }
    if (lessonUrl && !/^https?:\/\/\S+$/i.test(lessonUrl)) {
      setError("Link nguồn phải bắt đầu bằng http:// hoặc https://.");
      return;
    }
    const segments = isSubtitleContent(draft.rawText)
      ? parseSrtOrVtt(draft.rawText, "en")
      : splitTextIntoSegments(draft.rawText, "en");
    if (segments.length === 0) {
      setError("Không đọc được đoạn nội dung hoặc mốc thời gian hợp lệ.");
      return;
    }
    startTransition(async () => {
      const res = await saveLessonReference({
        courseTitle, lessonTitle, lessonUrl,
        segments,
      });
      if (!res.success) return setError(res.message);
      setLessonData(res.data);
      setShowSource(false);
      clear();
    });
  }

  function fillSample() {
    replace({ courseTitle: SAP_SAMPLE_LESSON.courseTitle,
      lessonTitle: SAP_SAMPLE_LESSON.lessonTitle,
      lessonUrl: SAP_SAMPLE_LESSON.lessonUrl, rawText: SAP_SAMPLE_LESSON.rawText });
    setError(null);
  }

  return { lessonData, setLessonData, showSource, setShowSource, draft, update, clear,
    error, setError, isPending, handleSaveLesson, fillSample };
}

function LessonWorkspace({ lesson, userId, guide }: {
  lesson: LessonWithCues; userId: string; guide: TutorLessonGuide | null;
}) {
  return <>
    <LessonCueTimeline cues={lesson.cues} />
    <SyncedVideoPlayer cues={lesson.cues} />
    <AiTutorBoard userId={userId}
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
  const { lessonData, setLessonData, showSource, setShowSource, draft, update, clear,
    error, setError, isPending, handleSaveLesson, fillSample } = useLessonReference(initialLesson, userId);
  const selection = useSelectedLesson(lessonData, initialLesson, initialGuide,
    setLessonData, setShowSource);
  const library = useLessonLibrary(selection.select, selection.deleted);

  return (
    <section className="space-y-4">
      <LessonHeader lessonData={lessonData} showSource={showSource}
        showLibrary={library.showLibrary} onToggleLibrary={() => {
          if (!library.showLibrary) setShowSource(false);
          library.toggle();
        }}
        onToggleSource={() => {
          if (!showSource && library.showLibrary) library.toggle();
          setShowSource((value) => !value);
        }} />

      {library.showLibrary && <LessonLibraryDrawer items={library.items}
        activeLessonId={lessonData?.lesson.id ?? null} status={library.status}
        loadError={library.error} isBusy={library.isBusy} onRetry={library.reload}
        onSelect={library.select} onDeleted={library.deleted} />}

      {showSource && (
        <LessonSourceDrawer
          draft={draft}
          error={error}
          isPending={isPending}
          onChange={update}
          onFileError={setError}
          onReset={() => { clear(); setError(null); }}
          onFillSample={fillSample}
          onSave={() => { if (library.showLibrary) library.toggle(); handleSaveLesson(); }}
        />
      )}

      {lessonData && <LessonWorkspace key={lessonData.lesson.id} lesson={lessonData}
        userId={userId} guide={selection.guide} />}
    </section>
  );
}
