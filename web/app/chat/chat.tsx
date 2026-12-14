"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type DynamicToolUIPart,
  type UIMessage,
} from "ai";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { requiresApproval } from "@/lib/approvals";
import type { PromptInfo } from "@/types";

const transport = new DefaultChatTransport({ api: "/api/chat" });

const TOOL_LABELS: Record<string, string> = {
  search_orders: "Поиск нарядов",
  get_order: "Карточка наряда",
  get_stats: "Загрузка и выручка",
  get_weather: "Погода на смену",
  assign_shift: "Назначение смены",
  close_shift: "Закрытие смены",
  mark_breakdown: "Отметка поломки",
  add_prescription: "Выдача предписания",
};

function toolLabel(name: string): string {
  return TOOL_LABELS[name] ?? name;
}

function toolStateLabel(
  part: DynamicToolUIPart,
  outputIsError: boolean,
): string {
  switch (part.state) {
    case "input-streaming":
      return "Аргументы";
    case "input-available":
      return "Выполняется";
    case "approval-requested":
      return "Нужно подтверждение";
    case "approval-responded":
      return part.approval.approved ? "Одобрено" : "Отклонено";
    case "output-available":
      return outputIsError ? "Отказ инструмента" : "Готово";
    case "output-error":
      return "Ошибка";
    case "output-denied":
      return "Отказ человека";
    default:
      return "";
  }
}

function formatJson(value: unknown): string {
  if (value === undefined) {
    return "";
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function toolOutputText(output: unknown): string {
  if (typeof output === "string") {
    return output;
  }
  if (output && typeof output === "object") {
    const record = output as Record<string, unknown>;
    for (const key of ["content", "contents"]) {
      const value = record[key];
      if (Array.isArray(value)) {
        const text = value
          .map((item) =>
            item && typeof item === "object" && "text" in item
              ? String((item as { text: unknown }).text)
              : "",
          )
          .filter(Boolean)
          .join("\n");
        if (text) {
          return text;
        }
      }
    }
  }
  return formatJson(output);
}

function toolOutputIsError(output: unknown): boolean {
  return Boolean(
    output &&
      typeof output === "object" &&
      "isError" in output &&
      (output as { isError?: unknown }).isError === true,
  );
}

function StatusBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-gray-300 bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
      {children}
    </span>
  );
}

function ApprovalState({
  part,
  onApprove,
  onDeny,
  disabled,
}: {
  part: DynamicToolUIPart;
  onApprove: (approvalId: string) => void;
  onDeny: (approvalId: string) => void;
  disabled: boolean;
}) {
  if (part.state === "approval-requested") {
    if (part.approval.isAutomatic) {
      return (
        <p className="text-sm text-yellow-800">
          Автоматическая проверка подтверждения…
        </p>
      );
    }
    return (
      <div className="mt-3 space-y-3 rounded-md border border-red-300 bg-red-50 p-3">
        <p className="text-sm font-medium text-red-900">
          Закрытие смены необратимо. Подтвердите операцию.
        </p>
        {part.approval.requestReason && (
          <p className="text-xs text-red-800">
            {part.approval.requestReason}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onApprove(part.approval.id)}
            className="btn-danger"
          >
            Подтвердить закрытие
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDeny(part.approval.id)}
            className="btn-secondary"
          >
            Отказаться
          </button>
        </div>
      </div>
    );
  }

  if (part.state === "approval-responded") {
    return (
      <p
        className={`mt-2 text-sm ${part.approval.approved ? "text-green-800" : "text-red-800"}`}
      >
        {part.approval.approved
          ? "Человек подтвердил операцию."
          : "Человек отказался. Операция не выполнена."}
      </p>
    );
  }

  if (part.state === "output-denied") {
    return (
      <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-900">
        Человек отказался. Операция не выполнена.
      </p>
    );
  }

  return null;
}

function ToolCallCard({
  part,
  onApprove,
  onDeny,
  disabled,
}: {
  part: DynamicToolUIPart;
  onApprove: (approvalId: string) => void;
  onDeny: (approvalId: string) => void;
  disabled: boolean;
}) {
  const label = toolLabel(part.toolName);
  const dangerous = requiresApproval(part.toolName);
  const input = formatJson(part.input);
  const output =
    part.state === "output-available" ? toolOutputText(part.output) : "";
  const outputIsError =
    part.state === "output-available" && toolOutputIsError(part.output);

  return (
    <div
      className={`mt-3 rounded-md border p-3 ${
        dangerous || outputIsError
          ? "border-red-300 bg-red-50"
          : "border-gray-300 bg-gray-50"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{label}</span>
        <code className="rounded bg-white px-1.5 py-0.5 text-xs text-gray-500">
          {part.toolName}
        </code>
        <StatusBadge>{toolStateLabel(part, outputIsError)}</StatusBadge>
      </div>

      {input && (
        <div className="mt-2">
          <p className="text-xs text-gray-500">Аргументы</p>
          <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-white p-2 text-xs text-gray-800">
            {input}
          </pre>
        </div>
      )}

      <ApprovalState
        part={part}
        onApprove={onApprove}
        onDeny={onDeny}
        disabled={disabled}
      />

      {part.state === "input-streaming" && (
        <p className="mt-2 text-sm text-gray-500">
          Модель формирует аргументы вызова…
        </p>
      )}
      {part.state === "input-available" && (
        <p className="mt-2 text-sm text-gray-500">
          Инструмент выполняется на MCP-сервере…
        </p>
      )}

      {output && (
        <div className="mt-2">
          <p
            className={`text-xs ${outputIsError ? "text-red-700" : "text-gray-500"}`}
          >
            {outputIsError ? "Отказ инструмента" : "Результат"}
          </p>
          <pre
            className={`mt-1 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded p-2 text-xs ${
              outputIsError
                ? "border border-red-200 bg-red-100 text-red-900"
                : "bg-white text-gray-800"
            }`}
          >
            {output}
          </pre>
        </div>
      )}

      {part.state === "output-error" && (
        <p className="mt-2 whitespace-pre-wrap text-sm text-red-800">
          {part.errorText}
        </p>
      )}
    </div>
  );
}

function PromptPanel({
  prompts,
  disabled,
  onSendPrompt,
}: {
  prompts: PromptInfo[];
  disabled: boolean;
  onSendPrompt: (prompt: PromptInfo, args: Record<string, string>) => void;
}) {
  const [openName, setOpenName] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const openPrompt = prompts.find((item) => item.name === openName);

  if (prompts.length === 0) {
    return null;
  }

  return (
    <div className="card">
      <p className="text-xs text-gray-500">Серверные промпты MCP</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {prompts.map((prompt) => {
          const hasArguments = prompt.arguments.length > 0;
          return (
            <button
              key={prompt.name}
              type="button"
              disabled={disabled}
              title={prompt.description}
              onClick={() => {
                if (!hasArguments) {
                  onSendPrompt(prompt, {});
                  return;
                }
                setOpenName(openName === prompt.name ? null : prompt.name);
                setValues(
                  Object.fromEntries(
                    prompt.arguments.map((argument) => [argument.name, ""]),
                  ),
                );
              }}
              className="rounded-full border border-gray-300 bg-white px-3 py-1 text-xs hover:border-blue-400 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {prompt.title ?? prompt.name}
            </button>
          );
        })}
      </div>

      {openPrompt && (
        <form
          className="mt-3 space-y-2 rounded-md bg-gray-50 p-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSendPrompt(openPrompt, values);
            setOpenName(null);
          }}
        >
          {openPrompt.arguments.map((argument) => (
            <label key={argument.name} className="block text-xs">
              <span className="text-gray-700">
                {argument.description ?? argument.name}
                {argument.required ? " *" : ""}
              </span>
              <input
                type="text"
                value={values[argument.name] ?? ""}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    [argument.name]: event.target.value,
                  }))
                }
                required={argument.required}
                placeholder="Значение"
                className="input mt-1"
              />
            </label>
          ))}
          <button type="submit" disabled={disabled} className="btn">
            Собрать промпт и отправить
          </button>
        </form>
      )}
    </div>
  );
}

export default function Chat({ prompts }: { prompts: PromptInfo[] }) {
  const {
    messages,
    sendMessage,
    status,
    error,
    stop,
    addToolApprovalResponse,
    clearError,
  } = useChat<UIMessage>({
    transport,
    sendAutomaticallyWhen:
      lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  const [input, setInput] = useState("");
  const [promptError, setPromptError] = useState<string | null>(null);
  const [promptBusy, setPromptBusy] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) {
      return;
    }
    setPromptError(null);
    if (error) {
      clearError();
    }
    await sendMessage({ text: trimmed });
  }

  async function sendPrompt(prompt: PromptInfo, args: Record<string, string>) {
    if (busy) {
      return;
    }
    setPromptBusy(true);
    setPromptError(null);
    try {
      const response = await fetch("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: prompt.name, arguments: args }),
      });
      const payload = (await response.json()) as {
        text?: string;
        error?: string;
      };
      if (!response.ok || typeof payload.text !== "string") {
        throw new Error(payload.error ?? "Не удалось собрать промпт.");
      }
      if (error) {
        clearError();
      }
      await sendMessage({ text: payload.text });
    } catch (cause) {
      setPromptError(
        cause instanceof Error
          ? cause.message
          : "Не удалось собрать промпт на сервере.",
      );
    } finally {
      setPromptBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input;
    setInput("");
    void submit(text);
  }

  return (
    <div className="flex min-h-[28rem] flex-1 flex-col gap-3">
      <div
        aria-live="polite"
        className="card flex-1 space-y-4 overflow-y-auto p-3 sm:p-4"
      >
        {messages.length === 0 && (
          <div className="mx-auto max-w-xl space-y-3 py-6 text-center">
            <p className="text-xl font-medium">
              Спросите о нарядах или попросите назначить смену
            </p>
            <p className="text-sm text-gray-600">
              Ассистент вызовет инструменты MCP и покажет каждый вызов:
              имя, аргументы и результат. Закрытие смены требует вашего
              подтверждения.
            </p>
            <ul className="space-y-1 text-left text-sm text-gray-600">
              <li>«Найди наряды Иванова»</li>
              <li>«Назначь смену водителю 1 на автомобиль 2, дата 2026-12-14»</li>
              <li>«Какая погода в Казани?»</li>
              <li>«Закрой наряд с id 4» — появится запрос подтверждения</li>
            </ul>
          </div>
        )}

        {messages.map((message) => (
          <article
            key={message.id}
            className={
              message.role === "user"
                ? "ml-auto max-w-[90%] rounded-lg bg-blue-600 px-3 py-2 text-sm text-white sm:max-w-[80%]"
                : "max-w-full"
            }
          >
            {message.role === "user" ? (
              <p className="whitespace-pre-wrap break-words">
                {message.parts
                  .map((part) => (part.type === "text" ? part.text : ""))
                  .join("")}
              </p>
            ) : (
              <div>
                {message.parts.map((part, index) => {
                  if (part.type === "text") {
                    return (
                      <p
                        key={`${message.id}-text-${index}`}
                        className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800"
                      >
                        {part.text}
                      </p>
                    );
                  }
                  if (part.type === "step-start") {
                    return index > 0 ? (
                      <hr
                        key={`${message.id}-step-${index}`}
                        className="my-3 border-gray-200"
                      />
                    ) : null;
                  }
                  if (part.type === "dynamic-tool") {
                    return (
                      <ToolCallCard
                        key={`${message.id}-${part.toolCallId}`}
                        part={part}
                        disabled={busy || promptBusy}
                        onApprove={(approvalId) => {
                          void addToolApprovalResponse({
                            id: approvalId,
                            approved: true,
                          });
                        }}
                        onDeny={(approvalId) => {
                          void addToolApprovalResponse({
                            id: approvalId,
                            approved: false,
                            reason: "Человек отказался в интерфейсе чата.",
                          });
                        }}
                      />
                    );
                  }
                  return null;
                })}
              </div>
            )}
          </article>
        ))}

        {busy && (
          <p className="animate-pulse text-sm text-gray-500">
            Ассистент отвечает…
          </p>
        )}
        <div ref={endRef} />
      </div>

      {(error || promptError) && (
        <p role="alert" className="alert-error">
          {promptError ?? error?.message}
        </p>
      )}

      <PromptPanel
        prompts={prompts}
        disabled={busy || promptBusy}
        onSendPrompt={(prompt, args) => {
          void sendPrompt(prompt, args);
        }}
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Сообщение ассистенту
        </label>
        <textarea
          id="chat-input"
          rows={2}
          value={input}
          disabled={busy}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              const text = input;
              setInput("");
              void submit(text);
            }
          }}
          placeholder={
            busy
              ? "Дождитесь окончания ответа…"
              : "Например: покажи открытые наряды за 2026-12-12"
          }
          className="input resize-y"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={busy || promptBusy || !input.trim()}
            className="btn"
          >
            Отправить
          </button>
          {busy && (
            <button
              type="button"
              onClick={() => void stop()}
              className="btn-secondary"
            >
              Остановить
            </button>
          )}
          <span className="text-xs text-gray-500">
            Enter — отправить, Shift+Enter — новая строка
          </span>
        </div>
      </form>
    </div>
  );
}
