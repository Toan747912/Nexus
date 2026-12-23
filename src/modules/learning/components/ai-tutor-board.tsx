"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/core/components/ui/button";
import { loadCachedTutorGuide, teachLessonTwoLayers } from "../actions/tutor-actions";
import type { AvailableAiModel } from "../actions/ai-model-actions";
import type {
  SupportLevel,
  TutorLessonGuide,
  TutorLessonSegment,
} from "../lib/ai-tutor-client";
import { AiModelSelector } from "./ai-model-selector";
import { CheckQuestionCard } from "./check-question-card";
import { KeyTermsFlashcards } from "./key-terms-flashcards";

const LEVEL_OPTIONS: { value: SupportLevel; label: string }[] = [
  { value: "beginner", label: "Mới bắt đầu (Dịch đủ)" },
  { value: "intermediate", label: "Trung cấp (Dịch câu khó)" },
  { value: "advanced", label: "Tự đọc tiếng Anh" },
];

function SegmentTerms({ terms }: { terms: string[] }) {
  if (terms.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
      {terms.map((term) => (
        <span key={term} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
          {term}
        </span>
      ))}
    </div>
  );
}

function SegmentCard({
  seg,
  revealed,
  onToggle,
}: {
  seg: TutorLessonSegment;
  revealed: boolean;
  onToggle: () => void;
}) {
  return (
    <article className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex size-7 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
            {seg.index}
          </span>
          {seg.viTranslation && (
            <button
              type="button"
              onClick={onToggle}
              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              {revealed ? "Ẩn bản dịch" : "Xem bản dịch"}
            </button>
          )}
        </div>
        <p className="text-[15px] font-semibold leading-relaxed text-slate-900">
          {seg.enText}
        </p>
        <p className="rounded-xl bg-indigo-50/70 p-3 text-sm leading-relaxed text-slate-700">
          <span className="font-semibold text-indigo-700">Ý chính: </span>
          {seg.viExplanation}
        </p>
        {seg.viTranslation && revealed && (
          <p className="rounded-xl border border-dashed border-indigo-200 bg-slate-50 p-3 text-xs italic leading-relaxed text-slate-600">
            {seg.viTranslation}
          </p>
        )}
      </div>
      <SegmentTerms terms={seg.keyTerms} />
    </article>
  );
}

function TutorGuideView({ guide, lessonId, userId }: { guide: TutorLessonGuide; lessonId: string; userId: string }) {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-white shadow-lg shadow-indigo-700/15 sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-100">
          Lớp 1 · Tổng quan kiến thức (Tiếng Việt)
        </p>
        <p className="mt-2.5 text-base leading-relaxed text-white/95 sm:text-lg">
          {guide.summaryVi}
        </p>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
          Lớp 2 · Đối chiếu tiếng Anh gốc ({guide.segments.length} đoạn)
        </p>
        <div className="grid gap-4 lg:grid-cols-2">
          {guide.segments.map((seg) => (
            <SegmentCard
              key={seg.index}
              seg={seg}
              revealed={Boolean(revealed[seg.index])}
              onToggle={() =>
                setRevealed((prev) => ({ ...prev, [seg.index]: !prev[seg.index] }))
              }
            />
          ))}
        </div>
      </div>

      <KeyTermsFlashcards segments={guide.segments} />
      <CheckQuestionCard userId={userId} lessonId={lessonId} questionVi={guide.checkQuestionVi}
        sourceTexts={guide.segments.map((segment) => segment.enText)} />
    </div>
  );
}

function TutorToolbar({ level, guide, isPending, showSettings, onLevelChange, onToggleSettings, onTeach }: {
  level: SupportLevel;
  guide: TutorLessonGuide | null;
  isPending: boolean;
  showSettings: boolean;
  onLevelChange: (level: SupportLevel) => void;
  onToggleSettings: () => void;
  onTeach: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-xs sm:px-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <label htmlFor="support-level" className="text-xs font-semibold text-slate-600">Mức hỗ trợ:</label>
        <select id="support-level" value={level} disabled={isPending}
          onChange={(event) => onLevelChange(event.target.value as SupportLevel)}
          className="min-h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 outline-none focus:border-indigo-500">
          {LEVEL_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onToggleSettings}>
          {showSettings ? "Ẩn cài đặt AI" : "Cài đặt AI"}
        </Button>
        <Button type="button" size="sm" onClick={onTeach} disabled={isPending}
          className="bg-indigo-600 text-white hover:bg-indigo-700">
          {isPending ? "Đang soạn bài..." : guide ? "Tạo lại bài giảng" : "Bắt đầu học với AI"}
        </Button>
      </div>
    </div>
  );
}

function TutorContent({ guide, lessonId, userId, isPending, error }: {
  guide: TutorLessonGuide | null;
  lessonId: string;
  userId: string;
  isPending: boolean;
  error: string | null;
}) {
  return (
    <>
      {isPending && (
        <progress aria-label="Giảng viên AI đang soạn bài" className="h-1.5 w-full overflow-hidden rounded-full accent-indigo-600" />
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}
      {guide ? <TutorGuideView guide={guide} lessonId={lessonId} userId={userId} /> : (
        <div className="rounded-3xl border border-dashed border-indigo-200 bg-indigo-50/40 p-10 text-center">
          <p className="text-base font-semibold text-indigo-900">Sẵn sàng cho buổi học của bạn</p>
          <p className="mt-1 text-sm text-slate-600">
            Chọn mức hỗ trợ rồi bấm <strong>Bắt đầu học với AI</strong> để nhận bài giảng 2 lớp tiếng Việt – tiếng Anh.
          </p>
        </div>
      )}
    </>
  );
}

function useCachedGuide(
  lessonId: string,
  level: SupportLevel,
  verifiedModel: AvailableAiModel | null,
  setGuide: (guide: TutorLessonGuide | null) => void
) {
  const lastRequestKey = useRef<string | null>(null);
  useEffect(() => {
    const requestKey = JSON.stringify([lessonId, level, verifiedModel?.provider, verifiedModel?.id]);
    if (lastRequestKey.current === null) {
      lastRequestKey.current = requestKey;
      return;
    }
    if (lastRequestKey.current === requestKey) return;
    lastRequestKey.current = requestKey;
    let active = true;
    const preferredModel = verifiedModel
      ? { provider: verifiedModel.provider, modelId: verifiedModel.id }
      : undefined;
    void loadCachedTutorGuide({ lessonId, supportLevel: level, preferredModel })
      .then((result) => {
        if (active && result.success && result.data) setGuide(result.data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [lessonId, level, verifiedModel, setGuide]);
}

export function AiTutorBoard({
  userId,
  lessonId,
  initialGuide = null,
}: {
  userId: string;
  lessonId: string;
  initialGuide?: TutorLessonGuide | null;
}) {
  const [level, setLevel] = useState<SupportLevel>("intermediate");
  const [guide, setGuide] = useState<TutorLessonGuide | null>(initialGuide);
  const [selectedModel, setSelectedModel] = useState<AvailableAiModel | null>(null);
  const [verifiedModel, setVerifiedModel] = useState<AvailableAiModel | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  useCachedGuide(lessonId, level, verifiedModel, setGuide);

  function handleTeach() {
    setError(null);
    startTransition(async () => {
      const res = await teachLessonTwoLayers({
        lessonId,
        supportLevel: level,
        ...(verifiedModel
          ? { preferredModel: { provider: verifiedModel.provider, modelId: verifiedModel.id } }
          : {}),
      });
      if (!res.success) return setError(res.message);
      setGuide(res.data);
    });
  }

  return (
    <section className="space-y-5">
      <TutorToolbar level={level} guide={guide} isPending={isPending} showSettings={showSettings}
        onLevelChange={(value) => { setLevel(value); setGuide(null); }}
        onToggleSettings={() => setShowSettings((value) => !value)}
        onTeach={handleTeach} />

      {showSettings && (
        <AiModelSelector selected={selectedModel} onSelect={(model) => {
          setSelectedModel(model);
          setVerifiedModel(null);
        }} onVerified={setVerifiedModel} />
      )}
      <TutorContent guide={guide} lessonId={lessonId} userId={userId} isPending={isPending} error={error} />
    </section>
  );
}
