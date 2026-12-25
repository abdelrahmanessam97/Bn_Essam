"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background:
            "radial-gradient(circle at 22% 16%, rgba(254,102,1,0.16), transparent 36%), #050506",
          color: "#f4f4f5",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 420,
              borderRadius: 22,
              border: "1px solid rgba(244,244,245,0.14)",
              background: "#111113",
              padding: "32px 28px",
              boxShadow: "0 28px 70px rgba(0,0,0,0.55)",
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: "#fe6601",
                textTransform: "uppercase",
              }}
            >
              Admin Studio · Error
            </p>
            <h1 style={{ margin: "12px 0 8px", fontSize: 24, fontWeight: 700 }}>
              Admin Studio could not start
            </h1>
            <p
              style={{
                margin: "0 0 24px",
                fontSize: 14,
                lineHeight: 1.6,
                color: "#a1a1aa",
              }}
            >
              An unexpected error interrupted rendering. Reload the page or try
              again.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{
                cursor: "pointer",
                height: 42,
                padding: "0 18px",
                borderRadius: 10,
                border: "none",
                background: "#fe6601",
                color: "#09090b",
                fontSize: 14,
                fontWeight: 700,
              }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
