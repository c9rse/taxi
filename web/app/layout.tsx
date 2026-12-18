import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import githubIcon from "../images/github.svg";
import logo from "../images/TaxiRoster.svg";
import "./globals.css";

export const metadata: Metadata = {};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body className="min-h-screen text-slate-900 antialiased">
        <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4">
          <header className="sticky top-0 z-20 -mx-4 mb-6 border-b border-slate-200/70 bg-white/90 px-4 py-3 backdrop-blur">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center">
                <Image
                  src={logo}
                  alt="TaxiRoster"
                  width={360}
                  height={64}
                  className="h-8 w-auto"
                  priority
                />
              </Link>
              <a
                href="https://github.com/c9rse/taxi"
                target="_blank"
                rel="noreferrer"
                title="BY SHED9X"
                aria-label="BY SHED9X — GitHub"
                className="inline-flex items-center opacity-50 transition-opacity hover:opacity-100"
              >
                <Image
                  src={githubIcon}
                  alt=""
                  width={20}
                  height={20}
                  className="h-7 w-7"
                />
              </a>
            </div>
          </header>

          <main className="flex-1 pb-10">{children}</main>

          <footer className="border-t border-slate-200/70 py-6 text-center text-xs font-semibold tracking-wide text-slate-400/60">
            BY SHED9X
          </footer>
        </div>
      </body>
    </html>
  );
}