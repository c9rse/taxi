"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { callToolText } from "@/lib/mcp";
import type { ActionResult } from "@/types";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function createOrderAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const driverId = Number(text(formData, "driver_id"));
  const vehicleId = Number(text(formData, "vehicle_id"));
  const tariffId = Number(text(formData, "tariff_id"));
  const shiftDate = text(formData, "shift_date");
  const shiftCode = text(formData, "shift_code") || "day";
  const notes = text(formData, "notes");

  if (!Number.isInteger(driverId) || driverId < 1) {
    return { error: "Выберите водителя." };
  }
  if (!Number.isInteger(vehicleId) || vehicleId < 1) {
    return { error: "Выберите автомобиль." };
  }
  if (!Number.isInteger(tariffId) || tariffId < 1) {
    return { error: "Выберите тариф." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(shiftDate)) {
    return { error: "Укажите дату смены." };
  }

  const result = await callToolText("assign_shift", {
    driver_id: driverId,
    vehicle_id: vehicleId,
    tariff_id: tariffId,
    shift_date: shiftDate,
    shift_code: shiftCode,
    ...(notes ? { notes } : {}),
  });

  if (result.isError) {
    return { error: result.text || "MCP-сервер не смог назначить смену." };
  }

  revalidatePath("/orders");
  revalidatePath("/");
  const match = result.text.match(/#(\d+)/);
  redirect(match ? `/orders/${match[1]}` : "/orders");
}

export async function closeShiftAction(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const rawId = text(formData, "order_id");
  const orderId = Number(rawId);
  if (!Number.isInteger(orderId) || orderId < 1) {
    return { error: "Некорректный идентификатор наряда." };
  }

  const tripsText = text(formData, "trips");
  const trips = tripsText === "" ? 0 : Number(tripsText);
  if (!Number.isInteger(trips) || trips < 0) {
    return { error: "Количество рейсов должно быть целым числом от 0." };
  }

  const distanceText = text(formData, "distance_km");
  const distanceKm = distanceText === "" ? 0 : Number(distanceText);
  if (Number.isNaN(distanceKm) || distanceKm < 0) {
    return { error: "Пробег должен быть числом от 0." };
  }

  const result = await callToolText("close_shift", {
    order_id: orderId,
    trips,
    distance_km: distanceKm,
  });
  if (result.isError) {
    return { error: result.text || "MCP-сервер не смог закрыть смену." };
  }

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/");
  redirect(`/orders/${orderId}`);
}
