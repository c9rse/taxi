"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="alert-error max-w-xl space-y-4">
      <div>
        <h2 className="text-xl font-bold">Страница недоступна</h2>
        <p className="mt-2">
          Не удалось получить данные. Проверьте, что MCP-сервер запущен на{" "}
          <code>127.0.0.1:8000</code>, и повторите попытку.
        </p>
        {error.digest ? (
          <p className="mt-2 text-xs">
            Код ошибки: <code>{error.digest}</code>
          </p>
        ) : null}
      </div>
      <button type="button" onClick={() => retry()} className="btn-danger">
        Повторить
      </button>
    </div>
  );
}
