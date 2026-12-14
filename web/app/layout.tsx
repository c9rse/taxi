import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Такси-парк: наряды водителей",
  description:
    "Веб-ассистент таксопарка на Next.js и собственном MCP-сервере.",
};

const navigation = [
  { href: "/", label: "Главная" },
  { href: "/orders", label: "Наряды" },
  { href: "/reference", label: "Справочник" },
  { href: "/chat", label: "Чат" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4">
          <header className="flex flex-col gap-3 border-b border-gray-200 py-4 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/">
              <span className="text-xs text-gray-500">
                Практика · MCP + Next.js
              </span>
              <h1 className="text-2xl font-bold text-gray-900">
                Такси-парк
              </h1>
            </Link>
            <nav aria-label="Основная навигация">
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {navigation.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-gray-600 hover:text-blue-700"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </header>

          <main className="flex-1 py-6">{children}</main>

          <footer className="border-t border-gray-200 py-4 text-xs text-gray-500">
            Данные нарядов хранятся в SQLite на MCP-сервере. Браузер не
            обращается к MCP-серверу напрямую.
          </footer>
        </div>
      </body>
    </html>
  );
}
