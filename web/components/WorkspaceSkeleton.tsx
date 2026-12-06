export function WorkspaceSkeleton({ label }: { label: string }) {
  return (
    <div className="page" role="status">
      <span className="sr-only">Loading {label}…</span>
      <div aria-hidden="true"><span className="skeleton heading" /><span className="skeleton lead" /></div>
      <div className="stat-grid" aria-hidden="true">
        {[1, 2, 3, 4].map((card) => (
          <div className="card stat" key={card}><span className="skeleton short" /><span className="skeleton metric" /></div>
        ))}
      </div>
      <div className="card skeleton-panel" aria-hidden="true">
        <span className="skeleton short" />
        <span className="skeleton" />
        <span className="skeleton lead" />
      </div>
    </div>
  );
}
