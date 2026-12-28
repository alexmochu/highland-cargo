import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Wholesale & Global Product Catalog",
  description:
    "Browse verified wholesale and bulk products sourced directly from Dubai, China, and the UK with worldwide shipping and secure payments.",
  cta: "Explore wholesale products and send an inquiry today.",
  path: "/products",
  keywords: [
    "Highland Cargo wholesale",
    "Highland Cargo products",
    "Dubai wholesale products",
    "China wholesale sourcing",
    "UK wholesale cargo",
    "Kenya wholesale import catalog",
  ],
});

export default function ProductsLayout({ children }) {
  return children;
}
