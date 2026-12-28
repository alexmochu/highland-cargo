import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Global Product Catalog",
  description:
    "Browse verified wholesale and retail products sourced from Dubai, China, and the UK with worldwide shipping and secure payments.",
  cta: "Explore products and send an inquiry today.",
  path: "/products",
  keywords: [
    "Highland Cargo products",
    "Dubai wholesale products",
    "China sourcing catalog",
    "UK cargo products",
    "Kenya import catalog",
  ],
});

export default function ProductsLayout({ children }) {
  return children;
}
