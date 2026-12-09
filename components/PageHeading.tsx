import type { ReactNode } from "react";

export function PageHeading({ title, children, actions }: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-head section-page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {children}
      </div>
      {actions}
    </header>
  );
}
