import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function fetchImageAsDataUri(url) {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "";
    if (!type.includes("png") && !type.includes("jpeg") && !type.includes("jpg")) {
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${type.split(";")[0]};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function ProductOpenGraphImage({ params }) {
  const { id } = await params;

  let product = null;
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
    const { data } = await supabase
      .from("products")
      .select("name, description, price, region, product_categories(name), product_images(image_url)")
      .eq("id", id)
      .maybeSingle();
    product = data;
  } catch {
    product = null;
  }

  const productName = product?.name || "Global Sourcing Product";
  const regionLabel = product?.region ? product.region.toUpperCase() : "GLOBAL";
  const categoryName = product?.product_categories?.name || "Verified Catalog";
  const rawPrice = product?.price ? String(product.price).trim() : "";
  const hasValidPrice = rawPrice && rawPrice !== "0" && rawPrice !== "$0";
  const rawDesc =
    product?.description?.trim() ||
    `Source ${productName} with reliable worldwide shipping and secure payments.`;
  const shortDesc = rawDesc.length > 130 ? `${rawDesc.slice(0, 127)}...` : rawDesc;

  const imageDataUri = await fetchImageAsDataUri(product?.product_images?.[0]?.image_url);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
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

        {/* Two-column body */}
        <div
          style={{
            display: "flex",
            flex: 1,
            padding: "42px 54px",
            gap: "44px",
            alignItems: "center",
          }}
        >
          {/* Left column: Brand + Badge + Title + Copy + CTA */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              flex: 1,
              height: "100%",
            }}
          >
            {/* Brand header */}
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  backgroundColor: "#0e1116",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: "19px",
                  borderRadius: "8px",
                }}
              >
                HC
              </div>
              <span style={{ fontSize: "20px", fontWeight: 800, color: "#0e1116" }}>
                Highland Cargo Africa
              </span>
            </div>

            {/* Middle content */}
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <div
                  style={{
                    backgroundColor: "#dcfce7",
                    color: "#166534",
                    padding: "6px 16px",
                    borderRadius: "9999px",
                    fontSize: "16px",
                    fontWeight: 700,
                    display: "flex",
                  }}
                >
                  {categoryName} · {regionLabel}
                </div>
                {hasValidPrice && (
                  <div
                    style={{
                      backgroundColor: "#dbeafe",
                      color: "#1e40af",
                      padding: "6px 14px",
                      borderRadius: "9999px",
                      fontSize: "16px",
                      fontWeight: 700,
                      display: "flex",
                    }}
                  >
                    {rawPrice}
                  </div>
                )}
              </div>

              <div
                style={{
                  fontSize: "46px",
                  fontWeight: 800,
                  color: "#0e1116",
                  lineHeight: 1.12,
                  letterSpacing: "-0.02em",
                }}
              >
                {productName.length > 48 ? `${productName.slice(0, 45)}...` : productName}
              </div>

              <div
                style={{
                  fontSize: "20px",
                  color: "#475569",
                  lineHeight: 1.4,
                }}
              >
                {shortDesc}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "16px", marginTop: "6px" }}>
                <div
                  style={{
                    backgroundColor: "#1b3a63",
                    color: "#ffffff",
                    padding: "13px 26px",
                    borderRadius: "10px",
                    fontSize: "20px",
                    fontWeight: 700,
                    display: "flex",
                  }}
                >
                  Send Inquiry →
                </div>
                <span style={{ fontSize: "16px", color: "#64748b", fontWeight: 600 }}>
                  Worldwide Shipping · Secure Payments
                </span>
              </div>
            </div>

            {/* Footer */}
            <div style={{ fontSize: "15px", color: "#64748b", fontWeight: 600 }}>
              HIGHLANDCARGOAFRICA.COM
            </div>
          </div>

          {/* Right column: Framed product image */}
          <div
            style={{
              width: "430px",
              height: "470px",
              borderRadius: "24px",
              backgroundColor: "#ffffff",
              border: "2px solid #e2e8f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              flexShrink: 0,
              boxShadow: "0 20px 40px rgba(15, 23, 42, 0.08)",
            }}
          >
            {imageDataUri ? (
              <img
                src={imageDataUri}
                alt={productName}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "12px",
                  color: "#1b3a63",
                }}
              >
                <div
                  style={{
                    width: "96px",
                    height: "96px",
                    backgroundColor: "#0e1116",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "40px",
                    fontWeight: 800,
                    borderRadius: "18px",
                  }}
                >
                  HC
                </div>
                <span style={{ fontSize: "20px", fontWeight: 700 }}>Highland Cargo Africa</span>
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    size
  );
}
