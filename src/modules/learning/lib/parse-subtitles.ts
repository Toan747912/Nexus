export interface ParsedSubtitleCue {
  startMs: number;
  endMs: number;
  text: string;
  languageCode: string;
}

function parseTimestampMs(raw: string): number | null {
  const match = raw.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{3})$/);
  if (!match) return null;
  const hours = Number(match[1] ?? "0");
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const millis = Number(match[4]);
  if (seconds > 59 || (match[1] && minutes > 59)) return null;
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + millis;
}

function parseBlock(block: string, languageCode: string): ParsedSubtitleCue | null {
  const lines = block
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const timeLineIndex = lines.findIndex((line) => line.includes("-->"));
  if (timeLineIndex === -1) return null;

  const timeLine = lines[timeLineIndex];
  if (!timeLine) return null;
  const [startRaw, endRaw] = timeLine.split("-->").map((part) => part.trim().split(/\s+/)[0]);
  const startMs = parseTimestampMs(startRaw ?? "");
  const endMs = parseTimestampMs(endRaw ?? "");
  if (startMs === null || endMs === null || endMs <= startMs) return null;

  const text = lines
    .slice(timeLineIndex + 1)
    .join(" ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return text ? { startMs, endMs, text, languageCode } : null;
}

export function parseSrtOrVtt(raw: string, languageCode = "en"): ParsedSubtitleCue[] {
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/^\uFEFF/, "");
  const body = normalized.replace(/^WEBVTT[^\n]*\n?/i, "").trim();
  if (!body) return [];

  return body
    .split(/\n{2,}/)
    .map((block) => parseBlock(block, languageCode))
    .filter((cue): cue is ParsedSubtitleCue => cue !== null);
}

export function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function isSubtitleContent(raw: string): boolean {
  return raw.includes("-->");
}
