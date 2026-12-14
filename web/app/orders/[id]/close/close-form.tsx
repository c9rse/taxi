"use client";

import { useActionState } from "react";

import type { ActionResult } from "@/types";

import { closeShiftAction } from "../../actions";

export function CloseShiftForm({
  orderId,
  driverName,
  shiftDate,
}: {
  orderId: number;
  driverName: string;
  shiftDate: string;
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    closeShiftAction,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="order_id" value={orderId} />

      {state.error ? (
        <div role="alert" className="alert-error">
          {state.error}
        </div>
      ) : null}

      <p className="card text-sm">
        Будет закрыта смена водителя <strong>{driverName}</strong> от{" "}
        <strong>{shiftDate}</strong>. Выручка зафиксируется по тарифу, наряд
        нельзя будет открыть снова.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="trips" className="text-sm font-medium">
            Рейсов за смену
          </label>
          <input
            id="trips"
            name="trips"
            type="number"
            min={0}
            defaultValue={0}
            className="input mt-1"
          />
        </div>
        <div>
          <label htmlFor="distance_km" className="text-sm font-medium">
            Пробег, км
          </label>
          <input
            id="distance_km"
            name="distance_km"
            type="number"
            min={0}
            step={0.1}
            defaultValue={0}
            className="input mt-1"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="btn-danger">
          {pending ? "Закрываем…" : "Да, закрыть смену безвозвратно"}
        </button>
        <a href={`/orders/${orderId}`} className="btn-secondary">
          Отмена
        </a>
      </div>
    </form>
  );
}
