import "server-only";
import type { AiJsonGenerator } from "@/core/contracts/ai-json-generator";

const GEMINI_TIMEOUT_MS = 45_000;

export function geminiJsonGenerator(apiKey: string, modelId = "gemini-3.5-flash-lite"): AiJsonGenerator {
  return {
    async generate(prompt) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
          cache: "no-store",
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.3,
            },
          }),
        }
      );
      if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
      const data = await response.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof raw !== "string") throw new Error("Gemini returned no JSON");
      return JSON.parse(raw) as unknown;
    },
  };
}
