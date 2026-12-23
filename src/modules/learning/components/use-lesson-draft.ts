"use client";

import { useEffect, useState } from "react";

export interface LessonDraftForm {
  courseTitle: string;
  lessonTitle: string;
  lessonUrl: string;
  rawText: string;
}

export const EMPTY_DRAFT: LessonDraftForm = {
  courseTitle: "", lessonTitle: "", lessonUrl: "", rawText: "",
};

export function useLessonDraft(userId: string) {
  const [draft, setDraft] = useState<LessonDraftForm>(EMPTY_DRAFT);
  const key = `nexus:learning:draft:${userId}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object") return;
      const values = parsed as Record<string, unknown>;
      if (["courseTitle", "lessonTitle", "lessonUrl", "rawText"].every(
        (field) => typeof values[field] === "string"
      )) {
        queueMicrotask(() => setDraft(values as unknown as LessonDraftForm));
      }
    } catch {
      // Ignore an invalid local draft.
    }
  }, [key]);

  function replace(next: LessonDraftForm) {
    setDraft(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Storage can be unavailable. */ }
  }

  function update(patch: Partial<LessonDraftForm>) {
    replace({ ...draft, ...patch });
  }

  function clear() {
    setDraft(EMPTY_DRAFT);
    try { localStorage.removeItem(key); } catch { /* Storage can be unavailable. */ }
  }

  return { draft, update, replace, clear };
}
