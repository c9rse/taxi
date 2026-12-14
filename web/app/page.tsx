import Link from "next/link";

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

export default async function HomePage() {
  const mcp = await checkMcpConnection();

  return (
    <div className="space-y-6">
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
