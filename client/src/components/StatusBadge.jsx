const VARIANT_MAP = {
  paid: "badge-success",
  active: "badge-success",
  inactive: "badge-neutral",
  resolved: "badge-success",
  closed: "badge-neutral",
  occupied: "badge-success",
  checked_out: "badge-neutral",
  confirmed: "badge-success",
  open: "badge-danger",
  overdue: "badge-danger",
  urgent: "badge-danger",
  emergency: "badge-danger",
  cancelled: "badge-neutral",
  in_progress: "badge-warning",
  pending: "badge-warning",
  high: "badge-warning",
  maintenance: "badge-warning",
  expected: "badge-info",
  checked_in: "badge-info",
  vacant: "badge-info",
  admin: "badge-danger",
  staff: "badge-warning",
  resident: "badge-info"
};

export default function StatusBadge({ value }) {
  const key = String(value || "").toLowerCase();
  const variant = VARIANT_MAP[key] || "badge-neutral";
  const label = String(value || "").replace(/_/g, " ");
  return <span className={`badge ${variant}`}>{label}</span>;
}
