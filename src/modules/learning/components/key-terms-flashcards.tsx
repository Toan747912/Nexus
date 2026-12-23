"use client";

import { useMemo, useState } from "react";
import { Button } from "@/core/components/ui/button";
import type { TutorLessonSegment } from "../lib/ai-tutor-client";

interface FlashcardItem {
  term: string;
  enContext: string;
  viExplanation: string;
  segmentIndex: number;
}

function buildFlashcards(segments: TutorLessonSegment[]): FlashcardItem[] {
  const seen = new Set<string>();
  const cards: FlashcardItem[] = [];

  for (const seg of segments) {
    for (const rawTerm of seg.keyTerms) {
      const term = rawTerm.trim();
      const key = term.toLowerCase();
      if (!term || seen.has(key)) continue;
      seen.add(key);
      cards.push({
        term,
        enContext: seg.enText,
        viExplanation: seg.viExplanation,
        segmentIndex: seg.index,
      });
    }
  }
  return cards;
}

function FlashcardFace({ card, flipped, onFlip }: {
  card: FlashcardItem; flipped: boolean; onFlip: () => void;
}) {
  return <button type="button" onClick={onFlip}
    aria-label={flipped ? "Xem mặt trước thẻ" : "Lật xem giải thích"}
    className="flex min-h-36 w-full flex-col items-center justify-center rounded-2xl border border-indigo-200 bg-white p-6 text-center shadow-xs transition hover:border-indigo-400 hover:shadow-md">
    {!flipped ? <div className="space-y-2">
      <span className="text-xs font-medium text-slate-400">
        Đoạn #{card.segmentIndex} · Bấm để lật
      </span>
      <p className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {card.term}
      </p>
    </div> : <div className="space-y-2 text-left">
      <p className="text-sm font-medium leading-relaxed text-indigo-900">
        {card.viExplanation}
      </p>
      <p className="border-t border-slate-100 pt-2 text-xs italic text-slate-500">
        “{card.enContext}”
      </p>
    </div>}
  </button>;
}

export function KeyTermsFlashcards({ segments }: { segments: TutorLessonSegment[] }) {
  const cards = useMemo(() => buildFlashcards(segments), [segments]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (cards.length === 0) return null;

  const safeIndex = index % cards.length;
  const current = cards[safeIndex];
  if (!current) return null;

  function goTo(nextIndex: number) {
    setFlipped(false);
    setIndex((nextIndex + cards.length) % cards.length);
  }

  return (
    <section className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
          Ôn tập từ khóa (Flashcards)
        </p>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-700 shadow-xs">
          {safeIndex + 1} / {cards.length}
        </span>
      </div>

      <FlashcardFace card={current} flipped={flipped}
        onFlip={() => setFlipped((value) => !value)} />

      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => goTo(safeIndex - 1)}>
          ← Trước
        </Button>
        <Button type="button" variant="secondary" size="sm" className="min-h-11" onClick={() => setFlipped((v) => !v)}>
          {flipped ? "Xem từ khóa" : "Lật thẻ"}
        </Button>
        <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => goTo(safeIndex + 1)}>
          Tiếp →
        </Button>
      </div>
    </section>
  );
}
