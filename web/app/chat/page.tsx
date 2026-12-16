import Chat from "./chat";

export const dynamic = "force-dynamic";

export default function ChatPage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="max-w-3xl space-y-2">
        <h2 className="text-2xl font-bold">Чат-ассистент</h2>
        <p className="text-xs text-slate-500">
          Модель: {process.env.LLM_MODEL ?? "qwen3:4b-instruct"}. Если ответа
          нету — Ollama не запущена.
        </p>
      </header>

      <Chat />
    </div>
  );
}
