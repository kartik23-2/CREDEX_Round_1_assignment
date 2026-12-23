import { estimateIntakeTokenCostUsd } from "@/lib/intake/cost-guard";
import {
  buildIntakeUserPrompt,
  GEMINI_INTAKE_RESPONSE_SCHEMA,
  INTAKE_SYSTEM_PROMPT,
} from "@/lib/intake/prompt";
import { parseIntakeLlmJson, type IntakeLlmOutput } from "@/lib/schemas/intake";

const LLM_TIMEOUT_MS = 10_000;
const MAX_OUTPUT_TOKENS = 1_200;

export type ParseWorkloadResult =
  | {
      ok: true;
      provider: "gemini" | "groq";
      model: string;
      data: IntakeLlmOutput;
      estimatedCostUsd: number;
    }
  | {
      ok: false;
      reason: "disabled" | "timeout" | "provider_error" | "invalid_output";
      message: string;
      estimatedCostUsd: number;
    };

export function isAiIntakeConfigured(): boolean {
  if (process.env.AI_INTAKE_ENABLED?.toLowerCase() === "false") {
    return false;
  }
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim() && !process.env.GEMINI_API_KEY.includes("your_gemini"));
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
  return hasGemini || hasGroq;
}

async function callGemini(description: string): Promise<ParseWorkloadResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash-lite";
  if (!apiKey || apiKey.includes("your_gemini")) {
    return {
      ok: false,
      reason: "disabled",
      message: "Gemini API key is not configured.",
      estimatedCostUsd: 0,
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: INTAKE_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildIntakeUserPrompt(description) }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
          responseSchema: GEMINI_INTAKE_RESPONSE_SCHEMA,
        },
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        reason: "provider_error",
        message: `AI intake provider returned status ${response.status}.`,
        estimatedCostUsd: 0,
      };
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const estimatedCostUsd = estimateIntakeTokenCostUsd(
      payload.usageMetadata?.promptTokenCount ?? 400,
      payload.usageMetadata?.candidatesTokenCount ?? 300,
    );

    const validated = parseIntakeLlmJson(rawText);
    if (!validated.ok) {
      return {
        ok: false,
        reason: "invalid_output",
        message: validated.error,
        estimatedCostUsd,
      };
    }

    return {
      ok: true,
      provider: "gemini",
      model,
      data: validated.data,
      estimatedCostUsd,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        reason: "timeout",
        message: "AI intake timed out after 10 seconds. Please fill the form manually.",
        estimatedCostUsd: 0,
      };
    }
    return {
      ok: false,
      reason: "provider_error",
      message: "Could not reach AI intake service. Please use the manual form.",
      estimatedCostUsd: 0,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function callGroqFallback(description: string): Promise<ParseWorkloadResult> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = "openai/gpt-oss-20b";
  if (!apiKey) {
    return {
      ok: false,
      reason: "disabled",
      message: "Groq fallback key is not configured.",
      estimatedCostUsd: 0,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: MAX_OUTPUT_TOKENS,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: buildIntakeUserPrompt(description) },
        ],
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        reason: "provider_error",
        message: `Fallback intake provider returned status ${response.status}.`,
        estimatedCostUsd: 0,
      };
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const rawText = payload.choices?.[0]?.message?.content ?? "";
    const estimatedCostUsd = estimateIntakeTokenCostUsd(
      payload.usage?.prompt_tokens ?? 400,
      payload.usage?.completion_tokens ?? 300,
    );

    const validated = parseIntakeLlmJson(rawText);
    if (!validated.ok) {
      return {
        ok: false,
        reason: "invalid_output",
        message: validated.error,
        estimatedCostUsd,
      };
    }

    return {
      ok: true,
      provider: "groq",
      model,
      data: validated.data,
      estimatedCostUsd,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: false,
        reason: "timeout",
        message: "AI intake timed out after 10 seconds. Please fill the form manually.",
        estimatedCostUsd: 0,
      };
    }
    return {
      ok: false,
      reason: "provider_error",
      message: "Fallback AI intake service failed. Please use the manual form.",
      estimatedCostUsd: 0,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function parseWorkloadDescription(description: string): Promise<ParseWorkloadResult> {
  if (!isAiIntakeConfigured()) {
    return {
      ok: false,
      reason: "disabled",
      message: "AI intake is currently turned off. Use the manual form below to calculate savings.",
      estimatedCostUsd: 0,
    };
  }

  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim() && !process.env.GEMINI_API_KEY.includes("your_gemini"));
  if (hasGemini) {
    const primary = await callGemini(description);
    if (primary.ok) return primary;

    if (process.env.GROQ_API_KEY?.trim()) {
      const fallback = await callGroqFallback(description);
      if (fallback.ok) {
        return {
          ...fallback,
          estimatedCostUsd: primary.estimatedCostUsd + fallback.estimatedCostUsd,
        };
      }
      return {
        ...fallback,
        estimatedCostUsd: primary.estimatedCostUsd + fallback.estimatedCostUsd,
      };
    }
    return primary;
  }

  return callGroqFallback(description);
}
