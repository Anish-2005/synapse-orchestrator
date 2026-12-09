import type { ReactNode } from "react";

export function EmptyState({ icon, title, description, layout = "panel", children }: {
  icon: ReactNode;
  title: string;
  description?: string;
  layout?: "panel" | "inline" | "page";
  children?: ReactNode;
}) {
  const Title = layout === "page" ? "h1" : "p";
  return (
    <div className="empty-state" data-layout={layout}>
      <span className="empty-icon" aria-hidden="true">{icon}</span>
      <div className="empty-copy">
        <Title className="empty-title">{title}</Title>
        {description && <p className="empty-sub">{description}</p>}
      </div>
      {children && <div className="empty-actions">{children}</div>}
    </div>
  );
}
