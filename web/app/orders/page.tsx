import Link from "next/link";

import { friendlyMcpError, getOrders, getReference } from "@/lib/mcp";
import type { Order, ReferencePayload } from "@/types";

import { BreakdownBadge, StatusBadge } from "./status-badge";

export const dynamic = "force-dynamic";

const SHIFT_LABELS: Record<string, string> = {
  day: "дневная",
  night: "ночная",
};

function OrderCard({ order }: { order: Order }) {
  return (
    <Link
      href={`/orders/${order.id}`}
      className="card flex h-full flex-col hover:border-black"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold leading-snug">
          {order.driver_name}
        </h2>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatusBadge status={order.status} />
          {order.breakdown ? <BreakdownBadge /> : null}
        </div>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Наряд #{order.id} · {order.shift_date}
      </p>
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-xs text-slate-500">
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
      <ul className="mt-3 divide-y divide-slate-100 text-sm">
        {rows.map(({ vehicle, shifts, revenue }) => (
          <li
            key={vehicle.id}
            className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0"
          >
            <span>
              {vehicle.plate} {vehicle.brand} {vehicle.model}
              {vehicle.status === "breakdown" ? (
              <BreakdownBadge className="ml-2" />
              ) : null}
            </span>
            <span className="text-slate-500">
              нарядов: {shifts}, выручка: {revenue.toFixed(2)} руб.
            </span>
          </li>
        ))}
      </ul>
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
          <h2 className="text-2xl font-bold">График водителей</h2>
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
        <p className="card text-slate-600">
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
