import Link from "next/link";

import { friendlyMcpError, getOrders, getReference } from "@/lib/mcp";
import type { Order, ReferencePayload } from "@/types";

import { StatusBadge } from "./status-badge";

export const dynamic = "force-dynamic";

const SHIFT_LABELS: Record<string, string> = {
  day: "дневная",
  night: "ночная",
};

function OrderCard({ order }: { order: Order }) {
  return (
    <Link
      href={`/orders/${order.id}`}
      className="card flex h-full flex-col hover:border-blue-400"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold leading-snug">
          {order.driver_name}
        </h2>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-gray-600">
        Наряд #{order.id} · {order.shift_date}
      </p>
      {order.breakdown ? (
        <span className="mt-2 inline-flex w-fit rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-xs font-medium text-red-900">
          Поломка
        </span>
      ) : null}
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs text-gray-500">
        <span>{order.vehicle}</span>
        <span>{order.tariff}</span>
        <span>{SHIFT_LABELS[order.shift_code] ?? order.shift_code}</span>
        {order.revenue !== null ? (
          <span>Выручка: {order.revenue.toFixed(2)} руб.</span>
        ) : null}
      </div>
    </Link>
  );
}

function UtilizationCard({
  orders,
  reference,
}: {
  orders: Order[];
  reference: ReferencePayload;
}) {
  const rows = reference.vehicles.map((vehicle) => {
    const own = orders.filter((order) => order.vehicle_id === vehicle.id);
    const revenue = own
      .filter((order) => order.status === "closed" && order.revenue !== null)
      .reduce((sum, order) => sum + (order.revenue ?? 0), 0);
    return { vehicle, shifts: own.length, revenue };
  });

  return (
    <section className="card">
      <h3 className="font-medium">Загрузка автомобилей</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {rows.map(({ vehicle, shifts, revenue }) => (
          <li
            key={vehicle.id}
            className="flex flex-wrap justify-between gap-x-4 gap-y-1"
          >
            <span>
              {vehicle.plate} {vehicle.brand} {vehicle.model}
              {vehicle.status === "breakdown" ? (
                <span className="ml-2 rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-xs text-red-900">
                  неисправен
                </span>
              ) : null}
            </span>
            <span className="text-gray-500">
              нарядов: {shifts}, выручка: {revenue.toFixed(2)} руб.
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-gray-500">
        Панель считает показатели по данным ресурса taxi://orders; тот же расчёт
        доступен инструментом get_stats в чате.
      </p>
    </section>
  );
}

export default async function OrdersPage() {
  let orders: Order[] = [];
  let error: string | null = null;
  let reference: ReferencePayload | null = null;

  try {
    orders = await getOrders();
  } catch (cause) {
    error = friendlyMcpError(cause);
  }
  if (!error) {
    try {
      reference = await getReference();
    } catch {
      reference = null;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Наряды водителей</h2>
          <p className="mt-1 text-sm text-gray-600">
            Данные прочитаны из ресурса <code>taxi://orders</code>.
            {error ? null : ` Записей: ${orders.length}.`}
          </p>
        </div>
        <Link href="/orders/new" className="btn">
          Назначить смену
        </Link>
      </div>

      {error ? (
        <div className="alert-error">
          <p className="font-medium">Наряды недоступны</p>
          <p className="mt-1">{error}</p>
        </div>
      ) : orders.length === 0 ? (
        <p className="card text-gray-700">
          Нарядов пока нет. Назначьте первую смену.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}

      {!error && reference ? (
        <UtilizationCard orders={orders} reference={reference} />
      ) : null}
    </div>
  );
}
