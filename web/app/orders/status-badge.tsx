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
      return "border-green-300 bg-green-100 text-green-900";
    case "open":
      return "border-blue-300 bg-blue-100 text-blue-900";
    default:
      return "border-gray-300 bg-gray-100 text-gray-700";
  }
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${statusClassName(status)}`}
    >
      {statusLabel(status)}
    </span>
  );
}
