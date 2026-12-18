import Link from "next/link";
import { notFound } from "next/navigation";

import { friendlyMcpError, getOrderById } from "@/lib/mcp";

import { BreakdownBadge, StatusBadge } from "../status-badge";

export const dynamic = "force-dynamic";

const SHIFT_LABELS: Record<string, string> = {
  day: "дневная",
  night: "ночная",
};

const prescriptionLabel = (status: string) =>
  status === "done" ? "выполнено" : "открыто";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId < 1) notFound();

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
  if (!order) notFound();

  const prescriptions = order.prescriptions ?? [];

  return (
    <article className="max-w-3xl space-y-6">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-2xl font-bold leading-tight">
            {order.driver_name}
          </h2>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-1 text-lg text-slate-700">
          Наряд #{order.id} на {order.shift_date}
        </p>
      </div>

      <dl className="card grid gap-4 sm:grid-cols-2">
        <Field label="Автомобиль">
          {order.vehicle}
          {order.vehicle_status === "breakdown" && (
            <BreakdownBadge className="ml-2" />
          )}
        </Field>
        <Field label="Тариф">{order.tariff}</Field>
        <Field label="Смена">
          {SHIFT_LABELS[order.shift_code] ?? order.shift_code}
        </Field>
        <Field label="Итоги смены">
          {order.status === "closed"
            ? `${order.trips} рейсов, ${order.distance_km} км, ${order.revenue?.toFixed(2)} руб.`
            : "смена не закрыта"}
        </Field>
        {order.status === "closed" && (
          <Field label="Закрыт">{order.closed_at ?? "—"}</Field>
        )}
        <Field label="Идентификатор">#{order.id}</Field>
      </dl>

      {order.breakdown && (
        <section className="space-y-2">
          <h3 className="font-medium">Отметка о поломке</h3>
          <p className="whitespace-pre-wrap text-sm text-slate-700">
            {order.breakdown}
          </p>
        </section>
      )}

      <section className="space-y-2">
        <h3 className="font-medium">Примечания</h3>
        <p className="whitespace-pre-wrap text-sm text-slate-700">
          {order.notes || "Примечаний пока нет."}
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="font-medium">Предписания</h3>
        {prescriptions.length === 0 ? (
          <p className="text-sm text-slate-600">Предписаний нет.</p>
        ) : (
          <ul className="space-y-1 text-sm text-slate-700">
            {prescriptions.map((prescription) => (
              <li key={prescription.id} className="whitespace-pre-wrap">
                {prescription.text} ({prescriptionLabel(prescription.status)})
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-3 pt-5">
        <Link href={`/orders/${order.id}/calc`} className="btn">
          Расчёт выручки
        </Link>
        {order.status === "open" && (
          <Link href={`/orders/${order.id}/close`} className="btn-danger">
            Закрыть смену
          </Link>
        )}
        <Link href="/chat" className="btn-secondary">
          Спросить ассистента
        </Link>
      </div>
    </article>
  );
}