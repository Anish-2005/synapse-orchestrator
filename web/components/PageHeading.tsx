import type { ReactNode } from "react";

export function PageHeading({ title, icon, children, actions }: {
  title: string;
  icon: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-head section-page-head">
      <div className="page-heading">
        <span className="page-heading-icon" aria-hidden="true">{icon}</span>
        <div className="page-heading-text">
          <h1 className="page-title">{title}</h1>
          {children}
        </div>
      </div>
      {actions}
    </header>
  );
}
