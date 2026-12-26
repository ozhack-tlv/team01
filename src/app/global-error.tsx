"use client";

// Last resort: replaces the whole page when even the root layout failed, so it brings its own styles.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="he" dir="rtl">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "Heebo, Arial, sans-serif", background: "#f5f3ff", color: "#0f172a", textAlign: "center" }}>
        <title>תקלה | NearMe+</title>
        <main style={{ padding: 24 }}>
          <h1 style={{ fontSize: 30, fontWeight: 800 }}>משהו השתבש לרגע</h1>
          <p style={{ fontSize: 18, color: "#475569" }}>נסו שוב בעוד כמה שניות.</p>
          <button onClick={() => retry()} style={{ marginTop: 16, padding: "14px 32px", border: 0, borderRadius: 16, background: "#6d28d9", color: "#fff", fontSize: 18, fontWeight: 700, cursor: "pointer" }}>לנסות שוב</button>
        </main>
      </body>
    </html>
  );
}
