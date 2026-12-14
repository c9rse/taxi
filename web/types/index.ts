export type OrderStatus = "open" | "closed";

export interface Prescription {
  id: number;
  text: string;
  status: "open" | "done";
  created_at: string;
}

export interface Order {
  id: number;
  driver_id: number;
  driver_name: string;
  vehicle_id: number;
  vehicle: string;
  vehicle_status: "ok" | "breakdown";
  tariff_id: number;
  tariff: string;
  tariff_base_fare: number;
  tariff_per_km: number;
  shift_date: string;
  shift_code: "day" | "night";
  status: OrderStatus;
  trips: number;
  distance_km: number;
  revenue: number | null;
  breakdown: string;
  notes: string;
  closed_at: string | null;
  created_at: string;
  prescriptions?: Prescription[];
}

export interface OrdersPayload {
  count: number;
  orders: Order[];
}

export interface ReferenceValue {
  value: string;
  label: string;
}

export interface Driver {
  id: number;
  full_name: string;
  license_no: string;
  phone: string;
  hired_at: string;
}

export interface Vehicle {
  id: number;
  plate: string;
  brand: string;
  model: string;
  year: number | null;
  status: "ok" | "breakdown";
}

export interface Tariff {
  id: number;
  code: string;
  name: string;
  base_fare: number;
  per_km: number;
}

export interface ReferencePayload {
  drivers: Driver[];
  vehicles: Vehicle[];
  tariffs: Tariff[];
  order_statuses: ReferenceValue[];
  shift_codes: ReferenceValue[];
  cities: string[];
  external_service: {
    base_url: string;
    forecast_path: string;
    description: string;
    cache_ttl_seconds: number;
    timeout_seconds: number;
  };
  limits: {
    max_output_chars: number;
    max_notes_chars: number;
    search_limit: number;
    external_limit: number;
  };
}

export interface ToolResult {
  text: string;
  isError: boolean;
}

export interface PromptArgument {
  name: string;
  description?: string;
  required?: boolean;
}

export interface PromptInfo {
  name: string;
  title?: string;
  description?: string;
  arguments: PromptArgument[];
}

export interface ActionResult {
  error?: string;
}

export interface ConnectionState {
  ok: boolean;
  message: string;
}
