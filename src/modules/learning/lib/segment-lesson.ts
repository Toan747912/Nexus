import type { LessonSegmentInput } from "../schemas/lesson-schema";

const DEFAULT_SEGMENT_STEP_MS = 10_000;

export function splitTextIntoSegments(
  rawText: string,
  languageCode = "en"
): LessonSegmentInput[] {
  const lines = rawText
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return lines.map((text, idx) => ({
    startMs: idx * DEFAULT_SEGMENT_STEP_MS,
    endMs: (idx + 1) * DEFAULT_SEGMENT_STEP_MS,
    text,
    languageCode,
  }));
}

export const SAP_SAMPLE_LESSON = {
  courseTitle: "Getting Started with SAP",
  courseUrl: "https://learning.sap.com/courses/getting-started-with-sap",
  lessonTitle: "Knowing the Key Facts about SAP",
  lessonUrl:
    "https://learning.sap.com/courses/getting-started-with-sap/knowing-the-key-facts-about-sap_f291ca80-c9c4-4245-9015-e4684ba81208",
  rawText: [
    "After completing this lesson, you will be able to summarize the key facts about SAP and what SAP is doing.",
    "SAP is one of the world's leading producers of software for the management of business processes.",
    "SAP provides cloud-based software for enterprise resource planning empowering all kind of industries and company sizes. The SAP Cloud ERP is called SAP S/4HANA Cloud.",
    "With SAP, organizations can run End-to-End Business Processes with centralized data management on a single trusted platform, integrated applications and SAP Business AI.",
    "SAP aims to turn companies into Autonomous Enterprises — using Joule, SAP's AI assistant, to support users in their daily work, and Joule agents to execute entire workflows. Humans remain in the loop.",
  ].join("\n"),
};