"use client";

import { useEffect, useRef, useState } from "react";
import { formatMs } from "../lib/parse-subtitles";

export interface SyncedCueItem {
  id?: string;
  startMs: number;
  endMs: number;
  text: string;
}

function useCueSync(cues: SyncedCueItem[]) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  function syncCue() {
    const currentMs = (videoRef.current?.currentTime ?? -1) * 1000;
    const found = cues.findIndex((cue) => currentMs >= cue.startMs && currentMs < cue.endMs);
    setActiveIndex((current) => current === found ? current : found);
  }

  function seekToCue(startMs: number, index: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = startMs / 1000;
    void video.play().catch(() => {});
    setActiveIndex(index);
  }

  return { videoRef, activeIndex, syncCue, seekToCue };
}

function CueButton({ cue, index, active, onSeek }: {
  cue: SyncedCueItem; index: number; active: boolean;
  onSeek: (startMs: number, index: number) => void;
}) {
  return (
    <button type="button" onClick={() => onSeek(cue.startMs, index)}
      aria-current={active ? "true" : undefined}
      className={`min-h-11 w-full rounded-xl border p-3 text-left text-xs transition ${active
        ? "border-indigo-400 bg-indigo-50 text-indigo-950 shadow-xs"
        : "border-slate-200/80 bg-slate-50/70 text-slate-700 hover:border-indigo-200 hover:bg-white"}`}>
      <span className="font-mono font-semibold text-indigo-600">
        {formatMs(cue.startMs)} – {formatMs(cue.endMs)}
      </span>
      <span className="mt-1 block leading-relaxed">{cue.text}</span>
    </button>
  );
}

function VideoWithCues({ cues, videoUrl }: {
  cues: SyncedCueItem[]; videoUrl: string;
}) {
  const { videoRef, activeIndex, syncCue, seekToCue } = useCueSync(cues);
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <video ref={videoRef} src={videoUrl} controls
          onTimeUpdate={syncCue} onSeeked={syncCue}
          className="aspect-video w-full rounded-xl bg-slate-950 object-contain" />
      </div>
      <div className="max-h-72 space-y-2 overflow-y-auto pr-1 lg:col-span-2">
        {cues.map((cue, index) => (
          <CueButton key={cue.id ?? `${cue.startMs}-${index}`} cue={cue} index={index}
            active={index === activeIndex} onSeek={seekToCue} />
        ))}
      </div>
    </div>
  );
}

export function SyncedVideoPlayer({ cues }: { cues: SyncedCueItem[] }) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  useEffect(() => () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
  }, [videoUrl]);

  function chooseVideo(file: File | undefined) {
    if (file) setVideoUrl(URL.createObjectURL(file));
  }
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Đồng bộ Video & Phụ đề
          </p>
          <p className="text-xs text-slate-500">
            Chọn file video (.mp4/.webm) trên máy để khớp với {cues.length} đoạn thời gian
          </p>
        </div>
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-600">
          Chọn video
          <input type="file" accept=".mp4,.webm,video/mp4,video/webm"
            onChange={(event) => chooseVideo(event.target.files?.[0])}
            className="hidden" />
        </label>
      </div>
      {videoUrl && <VideoWithCues key={videoUrl} cues={cues} videoUrl={videoUrl} />}
    </section>
  );
}
