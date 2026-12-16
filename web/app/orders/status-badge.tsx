const STATUS_LABELS: Record<string, string> = {
  open: "Смена открыта",
  closed: "Смена закрыта",
};

function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

function statusClassName(status: string): string {
  switch (status) {
    case "closed":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "open":
      return "border-blue-200 bg-blue-50 text-blue-700";
    default:
      return "border-slate-200 bg-slate-100 text-slate-600";
  }
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${statusClassName(status)}`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function BreakdownBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ${className}`}
    >
      Поломка
    </span>
  );
}
