import "server-only";
import { z } from "zod";
import { geminiJsonGenerator } from "@/core/services/gemini-json-generator";
import { openAiJsonGenerator } from "@/core/services/openai-json-generator";
import type { AiJsonGenerator } from "@/core/contracts/ai-json-generator";

const gradeSchema = z.object({
  score: z.number().int().min(0).max(100),
  feedbackVi: z.string().trim().min(1).max(2000),
  evidenceIndices: z.array(z.number().int().positive()).min(1).max(20),
});

export type CheckGrade = z.infer<typeof gradeSchema>;

function citedSourceIndices(feedbackVi: string, sourceCount: number): number[] {
  const cited = new Set<number>();
  const references = feedbackVi.matchAll(/đoạn\s+(\d+(?:\s*(?:,|và|&|-)\s*\d+)*)/giu);
  for (const reference of references) {
    for (const token of reference[1]?.matchAll(/\d+/g) ?? []) {
      const index = Number(token[0]);
      if (index >= 1 && index <= sourceCount) cited.add(index);
    }
  }
  return [...cited].sort((a, b) => a - b);
}

export async function gradeCheckAnswer(input: {
  questionVi: string;
  answerText: string;
  sourceTexts: string[];
}): Promise<CheckGrade> {
  const prompt = [
    "Bạn chấm mức hiểu bài dựa CHỈ trên nguồn đã cho. Không dùng độ dài câu trả lời để chấm.",
    "Đối chiếu từng ý trong câu trả lời với nguồn; nêu ý đúng, sai, thiếu và lý do bằng tiếng Việt.",
    "Không khẳng định người học đã hiểu nếu bằng chứng chưa đủ. Điểm 0-100 chỉ là mức hiểu câu hỏi này.",
    "Trong feedbackVi, ghi rõ số đoạn nguồn khi nêu ý đúng, sai hoặc thiếu. evidenceIndices phải khớp chính xác các đoạn được viện dẫn trong feedbackVi.",
    "Trả về JSON với score, feedbackVi, evidenceIndices (số thứ tự đoạn nguồn làm căn cứ).",
    JSON.stringify(input),
  ].join("\n");
  if (prompt.length > 40_000) throw new Error("Answer source exceeds pilot limit");
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  const providers: AiJsonGenerator[] = [];
  if (geminiKey) providers.push(geminiJsonGenerator(geminiKey));
  if (openAiKey) providers.push(openAiJsonGenerator(openAiKey));
  if (providers.length === 0) throw new Error("AI provider is not configured");
  for (const provider of providers) {
    try {
      const grade = gradeSchema.parse(await provider.generate(prompt));
      if (grade.evidenceIndices.some((index) => index > input.sourceTexts.length)) continue;
      const cited = citedSourceIndices(grade.feedbackVi, input.sourceTexts.length);
      return { ...grade, evidenceIndices: cited.length > 0 ? cited : grade.evidenceIndices };
    } catch { /* Try the next configured provider. */ }
  }
  throw new Error("AI providers could not grade this answer");
}
