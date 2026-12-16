import Image from "next/image";
import Link from "next/link";

import { checkMcpConnection } from "@/lib/mcp";

export const dynamic = "force-dynamic";

const sections = [
  {
    href: "/orders",
    title: "График водителей",
    text: "Смены парка" + "\n" + "Статус водителя" + "\n" + "Итоги дня",
    img: "/images/orders.png",
  },
  {
    href: "/orders/new",
    title: "Назначить смену",
    text: "Дата смены" + "\n" + "Водитель" + "\n" + "Автомобиль и тариф",
    img: "/images/new.png",
  },
  {
    href: "/reference",
    title: "Справочник",
    text: "Водители" + "\n" + "Автомобили" + "\n" + "Тарифы и города",
    img: "/images/reference.png",
  },
  {
    href: "/chat",
    title: "Чат-ассистент",
    text: "Вопрос словами" + "\n" + "Вызов инструмента" + "\n" + "Ответ модели",
    img: "/images/chat-yellow.png",
  },
];

export default async function HomePage() {
  const mcp = await checkMcpConnection();

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="card flex flex-col items-center gap-4 text-center hover:border-black"
          >
            <Image
              src={section.img}
              alt=""
              width={64}
              height={64}
              className="h-16 w-16"
            />
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-slate-900">
                {section.title}
              </h3>
              <p className="mt-1 text-sm leading-tight whitespace-pre-line text-slate-600">
                {section.text}
              </p>
            </div>
          </Link>
        ))}
      </section>

      {!mcp.ok && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300/70 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.8}
            stroke="currentColor"
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-500"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
            />
          </svg>
          <p>
            Панель откроется, но списки и формы будут показывать сообщение об
            ошибке, пока MCP-сервер не запущен. Инструкция — в README.md.
          </p>
        </div>
      )}
    </div>
  );
}
