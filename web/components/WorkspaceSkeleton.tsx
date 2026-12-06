export function WorkspaceSkeleton({ label }: { label: string }) {
  return (
    <div className="page" role="status">
      <span className="sr-only">Loading {label}…</span>
      <div className="section-page-head page-heading" aria-hidden="true">
        <span className="page-heading-icon" />
        <span className="skeleton short" />
      </div>
      <div className="console-skeleton" aria-hidden="true">
        <div className="skeleton-panel"><span className="skeleton short" /><span className="skeleton" /><span className="skeleton lead" /></div>
        <div className="skeleton-panel"><span className="skeleton short" /><span className="skeleton" /><span className="skeleton lead" /></div>
      </div>
    </div>
  );
}
