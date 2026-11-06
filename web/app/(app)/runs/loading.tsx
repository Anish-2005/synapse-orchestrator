export default function RunsLoading() {
  return (
    <div style={{ maxWidth: 1040, margin: "0 auto", padding: "1.5rem 1rem" }}>
      {/* Header skeleton */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
        }}
      >
        <div>
          <div
            style={{
              width: 140,
              height: 28,
              background: "var(--surface-2)",
              borderRadius: "var(--r-xs)",
              marginBottom: "0.5rem",
              animation: "pulse 1.5s ease-in-out infinite",
            }}
          />
          <div
            style={{
              width: 240,
              height: 16,
              background: "var(--surface-1)",
              borderRadius: "var(--r-xs)",
              animation: "pulse 1.5s ease-in-out infinite",
            }}
          />
        </div>
        <div
          style={{
            width: 110,
            height: 36,
            background: "var(--surface-2)",
            borderRadius: "var(--r-sm)",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        />
      </div>

      {/* Rows skeleton */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
        }}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            style={{
              padding: "1.25rem",
              background: "var(--surface-1)",
              border: "1px solid var(--border)",
              borderRadius: "var(--r-md)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div style={{ flex: 1 }}>
              <div
                style={{
                  width: `${65 - i * 5}%`,
                  height: 18,
                  background: "var(--surface-2)",
                  borderRadius: "var(--r-xs)",
                  marginBottom: "0.6rem",
                  animation: "pulse 1.5s ease-in-out infinite",
                }}
              />
              <div
                style={{
                  width: "30%",
                  height: 14,
                  background: "var(--surface-hover)",
                  borderRadius: "var(--r-xs)",
                  animation: "pulse 1.5s ease-in-out infinite",
                }}
              />
            </div>
            <div
              style={{
                width: 70,
                height: 24,
                background: "var(--surface-2)",
                borderRadius: "var(--r-pill)",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
