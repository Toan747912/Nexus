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
import { AiTutorBoard } from "./ai-tutor-board";
import type { TutorLessonGuide } from "../lib/ai-tutor-client";

interface EditorProps {
  rawText: string;
  error: string | null;
  isPending: boolean;
  onChangeText: (value: string) => void;
  onSave: () => void;
}

function LessonSourceDrawer(props: EditorProps) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="lesson-source-text" className="text-sm font-medium">
          Nội dung gốc tiếng Anh (dán thêm transcript nếu có)
        </label>
        <Button type="button" size="sm" onClick={props.onSave} disabled={props.isPending}>
          {props.isPending ? "Đang lưu..." : "Lưu bài học vào DB"}
        </Button>
      </div>
      <textarea
        id="lesson-source-text"
        rows={4}
        value={props.rawText}
        onChange={(e) => props.onChangeText(e.target.value)}
        className="mt-2.5 w-full rounded-xl border bg-background p-3 text-sm leading-relaxed outline-none focus:border-primary"
      />
      {props.error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {props.error}
        </p>
      )}
    </div>
  );
}

function LessonHeader({ lessonData, showSource, onToggle }: {
  lessonData: LessonWithCues | null;
  showSource: boolean;
  onToggle: () => void;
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
        <Button type="button" variant="outline" size="sm" onClick={onToggle}>
          {showSource ? "Ẩn nguồn bài học" : "Nguồn bài học"}
        </Button>
      </div>
    </div>
  );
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
  const [lessonData, setLessonData] = useState(initialLesson);
  const [showSource, setShowSource] = useState(!initialLesson);
  const [rawText, setRawText] = useState(SAP_SAMPLE_LESSON.rawText);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSaveSample() {
    setError(null);
    const segments = splitTextIntoSegments(rawText, "en");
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

  return (
    <section className="space-y-4">
      <LessonHeader lessonData={lessonData} showSource={showSource}
        onToggle={() => setShowSource((value) => !value)} />

      {showSource && (
        <LessonSourceDrawer
          rawText={rawText}
          error={error}
          isPending={isPending}
          onChangeText={setRawText}
          onSave={handleSaveSample}
        />
      )}

      {lessonData && <AiTutorBoard userId={userId} lessonId={lessonData.lesson.id} initialGuide={initialGuide} />}
    </section>
  );
}
