export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
          <path d="M6 6h4.5a4 4 0 0 1 4 4v4a4 4 0 0 0 4 4" stroke="currentColor" strokeWidth="1.6" />
          <path d="M6 18h3.5a4 4 0 0 0 4-4v-4a4 4 0 0 1 4-4H19" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="5" cy="6" r="2" fill="currentColor" />
          <circle cx="5" cy="18" r="1.55" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="19" cy="6" r="1.55" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="19" cy="18" r="2" fill="currentColor" />
        </svg>
      </span>
      <span>Synapse</span>
    </span>
  );
}
