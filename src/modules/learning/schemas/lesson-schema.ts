import { z } from "zod";

const validHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL nguồn bài học phải bắt đầu bằng http:// hoặc https://." }
  );

export const lessonSegmentInputSchema = z
  .object({
    startMs: z.number().int().min(0, "Mốc bắt đầu không được âm."),
    endMs: z.number().int().min(1, "Mốc kết thúc phải lớn hơn 0."),
    text: z.string().trim().min(1, "Nội dung đoạn gốc không được trống."),
    languageCode: z.string().trim().min(2).max(16).default("en"),
  })
  .refine((seg) => seg.endMs > seg.startMs, {
    message: "Mốc kết thúc phải lớn hơn mốc bắt đầu.",
  });

export const saveLessonReferenceSchema = z.object({
  courseTitle: z.string().trim().min(1, "Tên khóa học bắt buộc.").max(240),
  courseUrl: validHttpUrl.optional(),
  lessonTitle: z.string().trim().min(1, "Tên bài học bắt buộc.").max(240),
  lessonUrl: validHttpUrl.optional(),
  segments: z
    .array(lessonSegmentInputSchema)
    .min(1, "Bài học phải có ít nhất 1 đoạn nội dung gốc.")
    .max(200, "Tối đa 200 đoạn cho mỗi bài học thử nghiệm."),
});

export type LessonSegmentInput = z.infer<typeof lessonSegmentInputSchema>;
export type SaveLessonReferenceInput = z.infer<typeof saveLessonReferenceSchema>;
