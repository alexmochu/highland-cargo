import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") || "Highland Cargo Africa";
  const description =
    searchParams.get("description") ||
    "Air & sea freight, global sourcing from Dubai, China, and the UK to Kenya & East Africa.";
  const badge = searchParams.get("badge") || "Worldwide Shipping · Secure Payments";
  const cta = searchParams.get("cta") || "Request a Quote";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f8fafc",
          fontFamily: "sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top gradient accent bar */}
        <div
          style={{
            width: "100%",
            height: "10px",
            background: "linear-gradient(90deg, #1b3a63 0%, #ea580c 55%, #10b981 100%)",
            display: "flex",
          }}
        />

        {/* Subtle decorative background circle */}
        <div
          style={{
            position: "absolute",
            right: "-120px",
            top: "-80px",
            width: "480px",
            height: "480px",
            borderRadius: "9999px",
            background: "rgba(27, 58, 99, 0.06)",
            display: "flex",
          }}
        />

        {/* Main content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            padding: "48px 64px 40px 64px",
          }}
        >
          {/* Brand header */}
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "52px",
                height: "52px",
                backgroundColor: "#0e1116",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "22px",
                borderRadius: "10px",
              }}
            >
              HC
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "22px", fontWeight: 800, color: "#0e1116", letterSpacing: "0.02em" }}>
                HIGHLAND CARGO AFRICA
              </span>
              <span style={{ fontSize: "14px", fontWeight: 600, color: "#64748b" }}>
                Moving Anything Anywhere, Fast
              </span>
            </div>
          </div>

          {/* Center headline + description + CTA */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                backgroundColor: "#dcfce7",
                color: "#166534",
                padding: "8px 18px",
                borderRadius: "9999px",
                fontSize: "18px",
                fontWeight: 700,
              }}
            >
              {badge}
            </div>

            <div
              style={{
                fontSize: "52px",
                fontWeight: 800,
                color: "#0e1116",
                lineHeight: 1.12,
                letterSpacing: "-0.02em",
              }}
            >
              {title.length > 68 ? `${title.slice(0, 65)}...` : title}
            </div>

            <div
              style={{
                fontSize: "23px",
                color: "#475569",
                lineHeight: 1.4,
              }}
            >
              {description.length > 155 ? `${description.slice(0, 152)}...` : description}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "16px", marginTop: "6px" }}>
              <div
                style={{
                  backgroundColor: "#1b3a63",
                  color: "#ffffff",
                  padding: "14px 28px",
                  borderRadius: "10px",
                  fontSize: "22px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {cta} →
              </div>
              <span style={{ fontSize: "18px", color: "#64748b", fontWeight: 600 }}>
                Dubai · China · UK → Kenya & East Africa
              </span>
            </div>
          </div>

          {/* Bottom domain strip */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: "1px solid #e2e8f0",
              paddingTop: "18px",
              fontSize: "16px",
              color: "#64748b",
              fontWeight: 600,
            }}
          >
            <span>HIGHLANDCARGOAFRICA.COM</span>
            <span>+254 707 126 666</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
