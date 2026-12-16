import Link from "next/link";
import { notFound } from "next/navigation";

import { friendlyMcpError, getOrderById } from "@/lib/mcp";

export const dynamic = "force-dynamic";

const EXAMPLE_DISTANCES = [10, 25, 50];

export default async function CalcOrderPage({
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
        <p className="font-medium">Расчёт недоступен</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  if (!order) {
    notFound();
  }

  const revenueFor = (distance: number) =>
    (order.tariff_base_fare + order.tariff_per_km * distance).toFixed(2);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href={`/orders/${order.id}`} className="link text-sm">
          ← К карточке наряда
        </Link>
        <h2 className="mt-2 text-2xl font-bold">Расчёт выручки</h2>
        <p className="mt-1 text-slate-700">
          Наряд #{order.id} — {order.driver_name}, {order.shift_date}
        </p>
      </div>

      <section className="card space-y-3 text-sm">
        <h3 className="font-medium">Тариф «{order.tariff}»</h3>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Базовая ставка</dt>
            <dd className="mt-1">{order.tariff_base_fare.toFixed(2)} руб.</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Цена за километр</dt>
            <dd className="mt-1">{order.tariff_per_km.toFixed(2)} руб.</dd>
          </div>
        </dl>
        <p className="rounded-md bg-slate-50 p-3 text-slate-700">
          выручка = базовая ставка + пробег × цена за километр
        </p>
      </section>

      <section className="card space-y-3 text-sm">
        <h3 className="font-medium">Итоги смены</h3>
        {order.status === "closed" ? (
          <div>
            <p className="text-slate-700">
              Смена закрыта {order.closed_at}: {order.trips} рейсов,{" "}
              {order.distance_km} км →{" "}
              <strong>{order.revenue?.toFixed(2)} руб.</strong>
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Проверка: {order.tariff_base_fare} + {order.tariff_per_km} ×{" "}
              {order.distance_km} = {revenueFor(order.distance_km)} руб.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-slate-700">
              Смена ещё открыта: пробег и рейсы не подведены. Итоговая выручка
              фиксируется один раз при закрытии смены.
            </p>
            <Link href={`/orders/${order.id}/close`} className="btn-danger">
              Закрыть смену
            </Link>
          </div>
        )}
      </section>

      <section className="card space-y-2 text-sm">
        <h3 className="font-medium">Оценка по пробегу</h3>
        <ul className="space-y-1 text-slate-700">
          {EXAMPLE_DISTANCES.map((distance) => (
            <li key={distance}>
              {distance} км → {revenueFor(distance)} руб.
            </li>
          ))}
        </ul>
        <p className="text-xs text-slate-500">
          Значения посчитаны панелью по данным тарифа; ту же формулу применяет
          инструмент close_shift на MCP-сервере.
        </p>
      </section>
    </div>
  );
}
