import "server-only";
import type { AiJsonGenerator } from "@/core/contracts/ai-json-generator";

export function openAiJsonGenerator(apiKey: string, modelId = "gpt-4o-mini"): AiJsonGenerator {
  return {
    async generate(prompt) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
        body: JSON.stringify({
          model: modelId,
          temperature: 0.3,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!response.ok) throw new Error(`OpenAI HTTP ${response.status}`);
      const data = await response.json();
      const raw = data?.choices?.[0]?.message?.content;
      if (typeof raw !== "string") throw new Error("OpenAI returned no JSON");
      return JSON.parse(raw) as unknown;
    },
  };
}
