"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/core/components/ui/button";
import { getLatestLessonProgress, submitLessonCheckAnswer,
  type LessonProgressRecord } from "../actions/progress-actions";

interface Props { userId: string; lessonId: string; questionVi: string; sourceTexts: string[] }

function ProgressFeedback({ progress, sourceTexts }: {
  progress: LessonProgressRecord; sourceTexts: string[];
}) {
  return (
    <div className="space-y-2 rounded-xl bg-white/80 p-3 text-sm leading-relaxed text-slate-700">
      <p><strong>Điểm câu trả lời: {progress.score}/100.</strong> {progress.feedbackVi}</p>
      {progress.evidenceIndices.length > 0 && <div>
        <strong>Đoạn nguồn đối chiếu:</strong>
        <ul className="list-disc pl-5">{progress.evidenceIndices.map((index) => (
          <li key={index}>{sourceTexts[index - 1]}</li>
        ))}</ul>
      </div>}
    </div>
  );
}

export function CheckQuestionCard({ userId, lessonId, questionVi, sourceTexts }: Props) {
  const draftKey = `nexus:lesson-answer:${userId}:${lessonId}:${questionVi}`;
  const [answer, setAnswer] = useState("");
  const [progress, setProgress] = useState<LessonProgressRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    const draft = localStorage.getItem(draftKey);
    if (draft) queueMicrotask(() => { if (active) setAnswer(draft); });
    void getLatestLessonProgress({ lessonId, questionVi }).then((res) => {
      if (!active || !res.success || !res.data) return;
      setProgress(res.data);
      if (!draft) setAnswer(res.data.answerText);
    }).catch(() => { if (active) setError("Không tải được tiến độ gần nhất."); });
    return () => { active = false; };
  }, [draftKey, lessonId, questionVi]);

  function handleSubmit() {
    setError(null);
    startTransition(async () => {
      const res = await submitLessonCheckAnswer({ lessonId, questionVi, answerText: answer });
      if (!res.success) return setError(res.message);
      setProgress(res.data);
      localStorage.removeItem(draftKey);
    });
  }

  return (
    <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-5 text-sm text-amber-950">
      <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Thử thách hiểu bài</p>
      <p className="text-base font-medium leading-relaxed">{questionVi}</p>
      <label htmlFor="lesson-answer" className="block text-sm font-medium">Câu trả lời của bạn</label>
      <textarea id="lesson-answer" rows={4} maxLength={2000} value={answer}
        onChange={(event) => { setAnswer(event.target.value); localStorage.setItem(draftKey, event.target.value); }}
        className="w-full rounded-xl border border-amber-200 bg-white p-3 text-sm text-slate-900 outline-none focus:border-amber-500" />
      <Button type="button" size="sm" onClick={handleSubmit} disabled={isPending || answer.trim().length < 3}>
        {isPending ? "AI đang chấm..." : "Gửi câu trả lời"}
      </Button>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {progress && <ProgressFeedback progress={progress} sourceTexts={sourceTexts} />}
    </div>
  );
}
