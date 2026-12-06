import type { ReactNode } from "react";

export function MetricCard({ label, value, detail, icon }: {
  label: string;
  value: ReactNode;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <div className="card stat">
      <div className="stat-head">
        <div className="stat-label">{label}</div>
        <span className="stat-icon">{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}
