import Link from "next/link";

import { checkModelConnection } from "@/lib/llm";
import { checkMcpConnection } from "@/lib/mcp";

export const dynamic = "force-dynamic";

const sections = [
  {
    href: "/orders",
    title: "Наряды водителей",
    text: "Список записей из ресурса taxi://orders, карточки нарядов и загрузка парка.",
  },
  {
    href: "/orders/new",
    title: "Назначить смену",
    text: "Форма на Server Action: интерфейс вызывает инструмент assign_shift.",
  },
  {
    href: "/reference",
    title: "Справочник",
    text: "Водители, автомобили, тарифы и сведения о внешнем сервисе из ресурса.",
  },
  {
    href: "/chat",
    title: "Чат-ассистент",
    text: "Модель сама выбирает инструменты MCP и показывает каждый вызов.",
  },
];

function StatusCard({
  title,
  ok,
  message,
  hint,
}: {
  title: string;
  ok: boolean;
  message: string;
  hint: string;
}) {
  return (
    <div className="card">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={`h-2.5 w-2.5 rounded-full ${ok ? "bg-green-600" : "bg-red-500"}`}
        />
        <h2 className="font-medium">{title}</h2>
      </div>
      <p className="mt-2 text-sm text-gray-700">{message}</p>
      {!ok && <p className="mt-2 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export default async function HomePage() {
  const [mcp, model] = await Promise.all([
    checkMcpConnection(),
    checkModelConnection(),
  ]);

  return (
    <div className="space-y-6">
      <section className="max-w-3xl space-y-2">
        <h2 className="text-2xl font-bold">Наряды, ассистент и MCP-сервер</h2>
        <p className="text-gray-700">
          Панель работает без языковой модели: она сама читает ресурсы и
          вызывает инструменты сервера. Чат добавляет модель, которая выбирает
          инструменты и показывает каждый вызов.
        </p>
      </section>

      <section
        aria-label="Состояние подключений"
        className="grid gap-4 sm:grid-cols-2"
      >
        <StatusCard
          title="MCP-сервер"
          ok={mcp.ok}
          message={mcp.message}
          hint="Запустите python server.py в папке mcp-server и проверьте MCP_TOKEN."
        />
        <StatusCard
          title="Языковая модель"
          ok={model.ok}
          message={model.message}
          hint="Нужна Ollama на 127.0.0.1:11434 и модель qwen3:4b-instruct."
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="card hover:border-blue-400"
          >
            <h3 className="text-lg font-semibold">{section.title}</h3>
            <p className="mt-1 text-sm text-gray-600">{section.text}</p>
          </Link>
        ))}
      </section>

      {!mcp.ok && (
        <p className="rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-900">
          Панель откроется, но списки и формы будут показывать сообщение об
          ошибке, пока MCP-сервер не запущен. Инструкция — в README.md.
        </p>
      )}
    </div>
  );
}
