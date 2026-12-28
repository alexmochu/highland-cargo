import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { getURL } from "@/utils/helpers";
import { buildPageMetadata } from "@/lib/seo";
import ProductDetailClient from "./ProductDetailClient";

// Read-only, anon-key client for server-side metadata & JSON-LD generation.
function publicSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

const getPublicProduct = cache(async (id) => {
  const { data } = await publicSupabase()
    .from("products")
    .select(
      `
      id,
      name,
      description,
      price,
      region,
      suppliers(name),
      product_categories(name),
      product_images(image_url),
      product_pricing(min_quantity, max_quantity, price)
    `
    )
    .eq("id", id)
    .maybeSingle();
  return data;
});

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = await getPublicProduct(id);

  if (!product) {
    return buildPageMetadata({
      title: "Product Not Found",
      description: "Browse verified global products and shipping solutions on Highland Cargo Africa.",
      cta: "Explore our catalog today.",
      path: `/products/${id}`,
    });
  }

  const regionLabel = product.region ? ` (${product.region.toUpperCase()})` : "";
  const categoryLabel = product.product_categories?.name
    ? `${product.product_categories.name} · `
    : "";
  const rawPrice = product.price ? String(product.price).trim() : "";
  const priceLabel = rawPrice && rawPrice !== "0" && rawPrice !== "$0" ? ` Price: ${rawPrice}.` : "";
  const summary = product.description?.trim().slice(0, 120) || `Source ${product.name} with reliable global logistics.`;
  const image = product.product_images?.[0]?.image_url || getURL("/highland-cargo.png");

  return buildPageMetadata({
    title: `${product.name}${regionLabel} — Wholesale`,
    description: `${categoryLabel}${summary}${priceLabel}`,
    cta: "Wholesale & bulk orders available. Send an inquiry or request a quote today — Worldwide shipping & secure payments.",
    path: `/products/${id}`,
    image,
    keywords: [
      product.name,
      `${product.name} wholesale`,
      product.product_categories?.name,
      product.region,
      "wholesale",
      "Highland Cargo Africa",
      "worldwide shipping",
    ].filter(Boolean),
  });
}

export default async function ProductDetailPage({ params }) {
  const { id } = await params;
  const product = await getPublicProduct(id);
  const productUrl = getURL(`/products/${id}`);
  const images = (product?.product_images || []).map((img) => img.image_url).filter(Boolean);

  const jsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description || `${product.name} from Highland Cargo Africa`,
        image: images.length > 0 ? images : [getURL("/highland-cargo.png")],
        url: productUrl,
        category: product.product_categories?.name || undefined,
        brand: {
          "@type": "Brand",
          name: product.suppliers?.name || "Highland Cargo Africa",
        },
        offers: {
          "@type": "Offer",
          url: productUrl,
          availability: "https://schema.org/InStock",
          ...(product.price && !Number.isNaN(Number(String(product.price).replace(/[^0-9.]/g, "")))
            ? {
                price: String(product.price).replace(/[^0-9.]/g, ""),
                priceCurrency: "USD",
              }
            : {}),
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingDestination: {
              "@type": "DefinedRegion",
              name: "Worldwide",
            },
          },
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetailClient />
    </>
  );
}
