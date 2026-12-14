"use client";

import { useActionState } from "react";

import type {
  ActionResult,
  Driver,
  ReferenceValue,
  Tariff,
  Vehicle,
} from "@/types";

import { createOrderAction } from "../actions";

const inputClassName = "input mt-1";

export function OrderForm({
  drivers,
  vehicles,
  tariffs,
  shiftCodes,
}: {
  drivers: Driver[];
  vehicles: Vehicle[];
  tariffs: Tariff[];
  shiftCodes: ReferenceValue[];
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    createOrderAction,
    {},
  );

  return (
    <form action={formAction} className="max-w-2xl space-y-5">
      {state.error ? (
        <div role="alert" className="alert-error">
          {state.error}
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="driver_id" className="text-sm font-medium">
            Водитель <span className="text-red-700">*</span>
          </label>
          <select
            id="driver_id"
            name="driver_id"
            required
            className={inputClassName}
          >
            {drivers.map((driver) => (
              <option key={driver.id} value={driver.id}>
                {driver.full_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="vehicle_id" className="text-sm font-medium">
            Автомобиль <span className="text-red-700">*</span>
          </label>
          <select
            id="vehicle_id"
            name="vehicle_id"
            required
            className={inputClassName}
          >
            {vehicles.map((vehicle) => (
              <option
                key={vehicle.id}
                value={vehicle.id}
                disabled={vehicle.status !== "ok"}
              >
                {vehicle.plate} {vehicle.brand} {vehicle.model}
                {vehicle.status !== "ok" ? " — неисправен" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tariff_id" className="text-sm font-medium">
            Тариф <span className="text-red-700">*</span>
          </label>
          <select
            id="tariff_id"
            name="tariff_id"
            required
            className={inputClassName}
          >
            {tariffs.map((tariff) => (
              <option key={tariff.id} value={tariff.id}>
                {tariff.name} — {tariff.base_fare} руб. + {tariff.per_km} руб./км
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="shift_date" className="text-sm font-medium">
            Дата смены <span className="text-red-700">*</span>
          </label>
          <input
            id="shift_date"
            name="shift_date"
            type="date"
            required
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="shift_code" className="text-sm font-medium">
            Смена
          </label>
          <select
            id="shift_code"
            name="shift_code"
            defaultValue="day"
            className={inputClassName}
          >
            {shiftCodes.map((code) => (
              <option key={code.value} value={code.value}>
                {code.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="text-sm font-medium">
          Примечания
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          maxLength={2000}
          className={inputClassName}
          placeholder="Например, особенности смены или поручения диспетчера"
        />
      </div>

      <button type="submit" disabled={pending} className="btn">
        {pending ? "Назначаем…" : "Назначить смену"}
      </button>
    </form>
  );
}
