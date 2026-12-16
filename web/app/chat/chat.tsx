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
    <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
      {children}
    </span>
  );
}

type ConnectionStatus = {
  ok: boolean;
  message: string;
};

type StatusPayload = {
  mcp: ConnectionStatus;
  model: ConnectionStatus;
};

function ConnectionBadge({
  label,
  state,
}: {
  label: string;
  state: ConnectionStatus | null;
}) {
  if (!state) {
    return (
      <span
        title="Проверяем связку с MCP-сервером и моделью…"
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-500"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        {label}
      </span>
    );
  }
  return (
    <span
      title={state.message}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
        state.ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-red-200 bg-red-50 text-red-700"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${state.ok ? "bg-emerald-500" : "bg-red-500"}`}
      />
      {label}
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
      <div className="mt-3 space-y-3 rounded-lg border border-red-200 bg-red-50 p-3 shadow-sm">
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
        className={`mt-2 text-sm ${part.approval.approved ? "text-emerald-700" : "text-red-800"}`}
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
      className={`mt-3 rounded-lg border p-3 shadow-sm ${
        dangerous || outputIsError
          ? "border-red-200 bg-red-50"
          : "border-black bg-slate-50"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{label}</span>
        <code className="rounded bg-white px-1.5 py-0.5 text-xs text-slate-500 ring-1 ring-slate-200">
          {part.toolName}
        </code>
        <StatusBadge>{toolStateLabel(part, outputIsError)}</StatusBadge>
      </div>

      {input && (
        <div className="mt-2">
          <p className="text-xs text-slate-500">Аргументы</p>
          <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-md bg-white p-2 text-xs text-slate-800 ring-1 ring-slate-100">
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
        <p className="mt-2 text-sm text-slate-500">
          Модель формирует аргументы вызова…
        </p>
      )}
      {part.state === "input-available" && (
        <p className="mt-2 text-sm text-slate-500">
          Инструмент выполняется на MCP-сервере…
        </p>
      )}

      {output && (
        <div className="mt-2">
          <p
            className={`text-xs ${outputIsError ? "text-red-700" : "text-slate-500"}`}
          >
            {outputIsError ? "Отказ инструмента" : "Результат"}
          </p>
          <pre
            className={`mt-1 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md p-2 text-xs ${
              outputIsError
                ? "border border-red-200 bg-red-100 text-red-900"
                : "bg-white text-slate-800 ring-1 ring-slate-100"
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

export default function Chat() {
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
  const [connStatus, setConnStatus] = useState<StatusPayload | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    let alive = true;
    async function loadStatus() {
      try {
        const response = await fetch("/api/status", { cache: "no-store" });
        if (!response.ok) {
          throw new Error(String(response.status));
        }
        const data = (await response.json()) as StatusPayload;
        if (alive) {
          setConnStatus(data);
        }
      } catch {
        if (alive) {
          setConnStatus({
            mcp: {
              ok: false,
              message: "Не удалось проверить связь с MCP-сервером.",
            },
            model: {
              ok: false,
              message: "Не удалось проверить состояние модели.",
            },
          });
        }
      }
    }
    void loadStatus();
    const timer = setInterval(() => void loadStatus(), 30_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) {
      return;
    }
    if (error) {
      clearError();
    }
    await sendMessage({ text: trimmed });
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
          <div className="mx-auto max-w-xl space-y-3 py-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-black text-white">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.8}
                stroke="currentColor"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8Z"
                />
              </svg>
            </span>
            <p className="text-xl font-medium text-slate-900">
              Спросите о нарядах или попросите назначить смену
            </p>
            <p className="text-sm text-slate-500">
              Ассистент ответит данными парка и сам вызовет нужные
              инструменты MCP.
            </p>
          </div>
        )}

        {messages.map((message) => (
          <article
            key={message.id}
            className={
              message.role === "user"
                ? "ml-auto max-w-[90%] rounded-2xl rounded-br-md bg-blue-600 px-3.5 py-2 text-sm text-white shadow-sm sm:max-w-[80%]"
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
                        className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800"
                      >
                        {part.text}
                      </p>
                    );
                  }
                  if (part.type === "step-start") {
                    return index > 0 ? (
                      <hr
                        key={`${message.id}-step-${index}`}
                        className="my-3 border-slate-200"
                      />
                    ) : null;
                  }
                  if (part.type === "dynamic-tool") {
                    return (
                      <ToolCallCard
                        key={`${message.id}-${part.toolCallId}`}
                        part={part}
                        disabled={busy}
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
          <p className="text-sm text-slate-500">
            Ассистент отвечает…
          </p>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <p role="alert" className="alert-error">
          {error.message}
        </p>
      )}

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
            disabled={busy || !input.trim()}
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
          <div className="flex flex-wrap items-center gap-2">
            <ConnectionBadge label="MCP" state={connStatus?.mcp ?? null} />
            <ConnectionBadge label="QWEN" state={connStatus?.model ?? null} />
          </div>
        </div>
      </form>
    </div>
  );
}
