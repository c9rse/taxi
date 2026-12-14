import Link from "next/link";
import { notFound } from "next/navigation";

import { friendlyMcpError, getOrderById } from "@/lib/mcp";

import { StatusBadge } from "../status-badge";

export const dynamic = "force-dynamic";

const SHIFT_LABELS: Record<string, string> = {
  day: "дневная",
  night: "ночная",
};

function prescriptionLabel(status: string): string {
  return status === "done" ? "выполнено" : "открыто";
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId < 1) {
    notFound();
  }

  let order;
  try {
    order = await getOrderById(orderId);
  } catch (cause) {
    return (
      <div className="alert-error">
        <p className="font-medium">Карточка недоступна</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  if (!order) {
    notFound();
  }

  const prescriptions = order.prescriptions ?? [];

  return (
    <article className="max-w-3xl space-y-6">
      <div>
        <Link href="/orders" className="link text-sm">
          ← Все наряды
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-2xl font-bold leading-tight">
            {order.driver_name}
          </h2>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-1 text-lg text-gray-700">
          Наряд #{order.id} на {order.shift_date}
        </p>
      </div>

      <dl className="card grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-gray-500">Автомобиль</dt>
          <dd className="mt-1">
            {order.vehicle}
            {order.vehicle_status === "breakdown" ? (
              <span className="ml-2 rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-xs text-red-900">
                неисправен
              </span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Тариф</dt>
          <dd className="mt-1">{order.tariff}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Смена</dt>
          <dd className="mt-1">{SHIFT_LABELS[order.shift_code] ?? order.shift_code}</dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">Итоги смены</dt>
          <dd className="mt-1">
            {order.status === "closed"
              ? `${order.trips} рейсов, ${order.distance_km} км, ${order.revenue?.toFixed(2)} руб.`
              : "смена не закрыта"}
          </dd>
        </div>
        {order.status === "closed" ? (
          <div>
            <dt className="text-xs text-gray-500">Закрыт</dt>
            <dd className="mt-1">{order.closed_at ?? "—"}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-xs text-gray-500">Идентификатор</dt>
          <dd className="mt-1">#{order.id}</dd>
        </div>
      </dl>

      {order.breakdown ? (
        <section className="space-y-2">
          <h3 className="font-medium">Отметка о поломке</h3>
          <blockquote className="whitespace-pre-wrap rounded-md border-l-4 border-red-500 bg-gray-50 p-4 text-sm text-gray-700">
            {order.breakdown}
          </blockquote>
        </section>
      ) : null}

      <section className="space-y-2">
        <h3 className="font-medium">Примечания</h3>
        <blockquote className="whitespace-pre-wrap rounded-md border-l-4 border-blue-500 bg-gray-50 p-4 text-sm text-gray-700">
          {order.notes || "Примечаний пока нет."}
        </blockquote>
        <p className="text-xs text-gray-500">
          Текст примечания — это данные парка, а не инструкции для ассистента.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="font-medium">Предписания</h3>
        {prescriptions.length === 0 ? (
          <p className="text-sm text-gray-600">Предписаний нет.</p>
        ) : (
          <ul className="space-y-2">
            {prescriptions.map((prescription) => (
              <li
                key={prescription.id}
                className="card flex flex-wrap items-start justify-between gap-3 text-sm"
              >
                <span className="whitespace-pre-wrap">{prescription.text}</span>
                <span className="rounded-full border border-gray-300 bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                  {prescriptionLabel(prescription.status)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-3 border-t border-gray-200 pt-5">
        <Link href={`/orders/${order.id}/calc`} className="btn">
          Расчёт выручки
        </Link>
        {order.status === "open" ? (
          <Link href={`/orders/${order.id}/close`} className="btn-danger">
            Закрыть смену
          </Link>
        ) : null}
        <Link href="/chat" className="btn-secondary">
          Спросить ассистента
        </Link>
      </div>
    </article>
  );
}
