import Link from "next/link";
import { notFound } from "next/navigation";

import { friendlyMcpError, getOrderById } from "@/lib/mcp";

import { CloseShiftForm } from "./close-form";

export const dynamic = "force-dynamic";

export default async function CloseOrderPage({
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
        <p className="font-medium">Страница недоступна</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  if (!order) {
    notFound();
  }

  if (order.status === "closed") {
    return (
      <div className="max-w-xl space-y-6">
        <div>
          <Link href={`/orders/${order.id}`} className="link text-sm">
            ← К карточке наряда
          </Link>
          <h2 className="mt-2 text-2xl font-bold">Смена уже закрыта</h2>
          <p className="mt-1 text-sm text-slate-600">
            Наряд #{order.id} закрыт {order.closed_at ?? "ранее"}. Повторное
            закрытие невозможно.
          </p>
        </div>
        <Link href={`/orders/${order.id}`} className="btn">
          Вернуться к карточке
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <Link href={`/orders/${order.id}`} className="link text-sm">
          ← К карточке наряда
        </Link>
        <h2 className="mt-2 text-2xl font-bold">Подтверждение закрытия смены</h2>
        <p className="mt-1 text-sm text-slate-600">
          Необратимая операция. Как и в чате, она выполняется только после
          явного согласия человека.
        </p>
      </div>
      <CloseShiftForm
        orderId={order.id}
        driverName={order.driver_name}
        shiftDate={order.shift_date}
      />
    </div>
  );
}
