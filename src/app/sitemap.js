import { createClient } from "@supabase/supabase-js";
import { getURL } from "@/utils/helpers";

export default async function sitemap() {
  const staticRoutes = ["/", "/products", "/about", "/services", "/contact", "/docs"];
  const now = new Date();

  const entries = staticRoutes.map((route) => ({
    url: getURL(route),
    lastModified: now,
    changeFrequency: route === "/" || route === "/products" ? "daily" : "weekly",
    priority: route === "/" ? 1.0 : route === "/products" ? 0.9 : 0.7,
  }));

  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      );
      const { data: products } = await supabase
        .from("products")
        .select("id, created_at")
        .order("created_at", { ascending: false })
        .limit(5000);

      for (const product of products || []) {
        entries.push({
          url: getURL(`/products/${product.id}`),
          lastModified: product.created_at ? new Date(product.created_at) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
    }
  } catch {
    // Fall back to static routes if Supabase is unreachable at build time
  }

  return entries;
}
