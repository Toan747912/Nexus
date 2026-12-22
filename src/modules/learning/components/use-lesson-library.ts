"use client";

import { useState, useTransition } from "react";
import {
  listSavedLessons, loadLessonById, type LessonSummaryItem,
} from "../actions/lesson-library-actions";
import type { LessonWithCues } from "../actions/lesson-reference-actions";

function useLibraryLoad() {
  const [items, setItems] = useState<LessonSummaryItem[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    setStatus("loading");
    setError(null);
    try {
      const result = await listSavedLessons();
      if (!result.success) {
        setError(result.message);
        setStatus("error");
        return;
      }
      setItems(result.data);
      setStatus("ready");
    } catch {
      setError("Không thể tải thư viện bài học.");
      setStatus("error");
    }
  }

  return { items, setItems, status, error, setError, reload };
}

export function useLessonLibrary(
  onSelectLesson: (lesson: LessonWithCues) => Promise<void>,
  onDeleted: (id: string) => void
) {
  const [showLibrary, setShowLibrary] = useState(false);
  const { items, setItems, status, error, setError, reload } = useLibraryLoad();
  const [isBusy, startTransition] = useTransition();

  function toggle() {
    if (!showLibrary) void reload();
    setShowLibrary((current) => !current);
  }

  function select(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await loadLessonById(id);
        if (!result.success || !result.data) {
          setError(result.success ? "Không tìm thấy bài học." : result.message);
          return;
        }
        await onSelectLesson(result.data);
        setShowLibrary(false);
      } catch {
        setError("Không thể mở bài học. Hãy thử lại.");
      }
    });
  }

  function deleted(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    onDeleted(id);
  }

  return { showLibrary, items, status, error, isBusy, toggle, reload, select, deleted };
}
