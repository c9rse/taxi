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
        <h2 className="text-2xl font-bold">Назначение смены</h2>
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
