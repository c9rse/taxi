import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "TaxiRoster",
  description:
    "Веб-ассистент таксопарка на Next.js и собственном MCP-сервере.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="min-h-screen text-slate-900 antialiased">
        <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4">
          <header className="sticky top-0 z-20 -mx-4 mb-6 border-b border-slate-200/70 bg-white/90 px-4 backdrop-blur">
            <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-3">
                <Link href="/" className="text-2xl font-bold tracking-tight text-slate-900">
                  Taxi<span className="text-yellow-500">Roster</span>
                </Link>
                <a
                  href="https://github.com/c9rse/taxi"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium tracking-wide text-slate-500/50 hover:text-slate-900"
                >
                  BY SHED9X
                </a>
              </span>
            </div>
          </header>

          <main className="flex-1 pb-10">{children}</main>

          <footer className="border-t border-slate-200/70 py-6" />
        </div>
      </body>
    </html>
  );
}
