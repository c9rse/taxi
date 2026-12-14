import Link from "next/link";

import { friendlyMcpError, getReference } from "@/lib/mcp";

import { OrderForm } from "./order-form";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  let reference;
  try {
    reference = await getReference();
  } catch (cause) {
    return (
      <div className="alert-error">
        <p className="font-medium">Форма недоступна</p>
        <p className="mt-1">{friendlyMcpError(cause)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/orders" className="link text-sm">
          ← К нарядам
        </Link>
        <h2 className="mt-2 text-2xl font-bold">Назначение смены</h2>
        <p className="mt-1 text-sm text-gray-600">
          Форма отправляет Server Action, а он вызывает инструмент{" "}
          <code>assign_shift</code> на MCP-сервере. Справочник водителей,
          автомобилей и тарифов прочитан из ресурса{" "}
          <code>taxi://reference</code>.
        </p>
      </div>
      <OrderForm
        drivers={reference.drivers}
        vehicles={reference.vehicles}
        tariffs={reference.tariffs}
        shiftCodes={reference.shift_codes}
      />
    </div>
  );
}
