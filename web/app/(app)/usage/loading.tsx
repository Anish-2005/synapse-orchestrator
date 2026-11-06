export default function UsageLoading() {
  return (
    <div style={{ maxWidth: 1040, margin: "0 auto", padding: "1.5rem 1rem" }}>
      {/* Title skeleton */}
      <div style={{ marginBottom: "2rem" }}>
        <div
          style={{
            width: 160,
            height: 28,
            background: "var(--surface-2)",
            borderRadius: "var(--r-xs)",
            marginBottom: "0.5rem",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        />
        <div
          style={{
            width: 220,
            height: 16,
            background: "var(--surface-1)",
            borderRadius: "var(--r-xs)",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        />
      </div>

      {/* Metrics cards grid skeleton */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              padding: "1.25rem",
              background: "var(--surface-1)",
              border: "1px solid var(--border)",
              borderRadius: "var(--r-md)",
            }}
          >
            <div
              style={{
                width: "45%",
                height: 14,
                background: "var(--surface-2)",
                borderRadius: "var(--r-xs)",
                marginBottom: "0.75rem",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            />
            <div
              style={{
                width: "60%",
                height: 28,
                background: "var(--surface-hover)",
                borderRadius: "var(--r-xs)",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            />
          </div>
        ))}
      </div>

      {/* Main panel chart skeleton */}
      <div
        style={{
          padding: "1.5rem",
          background: "var(--surface-1)",
          border: "1px solid var(--border)",
          borderRadius: "var(--r-md)",
          height: 320,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            width: 180,
            height: 18,
            background: "var(--surface-2)",
            borderRadius: "var(--r-xs)",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        />
        <div
          style={{
            width: "100%",
            height: 220,
            background: "var(--surface-2)",
            borderRadius: "var(--r-sm)",
            opacity: 0.5,
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        />
      </div>
    </div>
  );
}
