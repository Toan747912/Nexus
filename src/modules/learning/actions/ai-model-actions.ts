"use server";

import { z } from "zod";
import { requireAuth, UnauthenticatedError } from "@/core/auth/require-auth";
import { fail, ok, type ActionResult } from "@/core/types/result";

export interface AvailableAiModel {
  provider: "gemini" | "openai";
  id: string;
  label: string;
}

export interface ModelCheckResult {
  provider: "gemini" | "openai";
  modelId: string;
  latencyMs: number;
  status: "ok";
}

const modelInputSchema = z.object({
  provider: z.enum(["gemini", "openai"]),
  modelId: z.string().trim().min(1).max(120),
});

async function fetchGeminiModels(apiKey: string): Promise<AvailableAiModel[]> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
    { cache: "no-store", signal: AbortSignal.timeout(10_000) }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as {
    models?: { name?: string; displayName?: string; supportedGenerationMethods?: string[] }[];
  };
  return (data.models ?? [])
    .filter((m) => m.name && m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => {
      const id = m.name!.replace(/^models\//, "");
      return { provider: "gemini" as const, id, label: `Gemini · ${m.displayName || id}` };
    });
}

async function fetchOpenAiModels(apiKey: string): Promise<AvailableAiModel[]> {
  const res = await fetch("https://api.openai.com/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { data?: { id?: string }[] };
  return (data.data ?? [])
    .filter((m) => m.id && /^gpt-|^o[134]/.test(m.id))
    .map((m) => ({ provider: "openai" as const, id: m.id!, label: `OpenAI · ${m.id!}` }));
}

export async function listAvailableAiModels(): Promise<ActionResult<AvailableAiModel[]>> {
  try {
    await requireAuth();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();
    const [geminiList, openAiList] = await Promise.all([
      geminiKey ? fetchGeminiModels(geminiKey) : Promise.resolve([]),
      openAiKey ? fetchOpenAiModels(openAiKey) : Promise.resolve([]),
    ]);
    return ok([...geminiList, ...openAiList]);
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    return fail("AI_ERROR", "Không thể quét danh sách model AI.");
  }
}

async function pingGemini(apiKey: string, modelId: string): Promise<Response> {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Trả về JSON: {"ok":true}' }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0 },
      }),
    }
  );
}

async function pingOpenAi(apiKey: string, modelId: string): Promise<Response> {
  return fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
    body: JSON.stringify({
      model: modelId,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: 'Trả về JSON: {"ok":true}' }],
    }),
  });
}

export async function testSelectedAiModel(rawInput: {
  provider: "gemini" | "openai";
  modelId: string;
}): Promise<ActionResult<ModelCheckResult>> {
  const parsed = modelInputSchema.safeParse(rawInput);
  if (!parsed.success) return fail("VALIDATION_ERROR", "Model không hợp lệ.");

  try {
    await requireAuth();
    const { provider, modelId } = parsed.data;
    const apiKey =
      provider === "gemini"
        ? process.env.GEMINI_API_KEY?.trim()
        : process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) return fail("CONFIG_ERROR", `Chưa cấu hình khóa API cho ${provider}.`);

    const start = Date.now();
    const res =
      provider === "gemini"
        ? await pingGemini(apiKey, modelId)
        : await pingOpenAi(apiKey, modelId);

    if (!res.ok) return fail("AI_ERROR", `${provider} HTTP ${res.status} — model không khả dụng.`);
    return ok({ provider, modelId, latencyMs: Date.now() - start, status: "ok" });
  } catch (error) {
    if (error instanceof UnauthenticatedError) return fail(error.code, error.message);
    return fail("AI_ERROR", "Model phản hồi lỗi hoặc quá thời gian chờ (15s).");
  }
}