import "server-only";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { ollama } from "ai-sdk-ollama";

import type { ConnectionState } from "@/types";

export function chatModel() {
  if (process.env.LLM_PROVIDER === "openai-compatible") {
    const provider = createOpenAICompatible({
      name: "llm",
      baseURL: process.env.LLM_BASE_URL!,
      apiKey: process.env.LLM_API_KEY,
    });
    return provider.chatModel(process.env.LLM_MODEL!);
  }
  return ollama(process.env.LLM_MODEL ?? "qwen3:4b-instruct");
}

export async function checkModelConnection(): Promise<ConnectionState> {
  const model = process.env.LLM_MODEL ?? "qwen3:4b-instruct";

  if (process.env.LLM_PROVIDER === "openai-compatible") {
    const baseURL = process.env.LLM_BASE_URL;
    const apiKey = process.env.LLM_API_KEY;
    if (!baseURL || !apiKey) {
      return {
        ok: false,
        message:
          "Для облачной модели не заданы LLM_BASE_URL или LLM_API_KEY в web/.env.local.",
      };
    }
    try {
      const response = await fetch(`${baseURL.replace(/\/$/, "")}/models`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        return {
          ok: false,
          message: `Облачный провайдер ответил кодом ${response.status}. Проверьте ключ и LLM_BASE_URL.`,
        };
      }
      return { ok: true, message: `Облачная модель ${model} доступна.` };
    } catch {
      return {
        ok: false,
        message:
          "Облачный провайдер не отвечает. Проверьте интернет и настройки LLM_BASE_URL.",
      };
    }
  }

  const baseURL = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";
  try {
    const response = await fetch(`${baseURL}/api/tags`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      return {
        ok: false,
        message: `Ollama ответила кодом ${response.status}. Проверьте запуск Ollama.`,
      };
    }
    const payload = (await response.json()) as {
      models?: Array<{ name?: string }>;
    };
    const names = (payload.models ?? []).map((item) => item.name ?? "");
    const found = names.some(
      (name) => name === model || name.startsWith(`${model}:`),
    );
    if (!found) {
      return {
        ok: false,
        message: `Ollama работает, но модель ${model} не загружена. Выполните ollama pull ${model}.`,
      };
    }
    return { ok: true, message: `Ollama готова, модель ${model} загружена.` };
  } catch {
    return {
      ok: false,
      message:
        "Ollama не запущена. Запустите Ollama и проверьте адрес 127.0.0.1:11434.",
    };
  }
}
