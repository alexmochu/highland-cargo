import { getURL } from "@/utils/helpers";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products", "/products/*", "/about", "/services", "/contact", "/docs"],
        disallow: [
          "/admin",
          "/admin/*",
          "/api/*",
          "/auth",
          "/auth/*",
          "/dashboard",
          "/choose-role",
          "/pos",
          "/pos/*",
          "/supplier",
          "/supplier-onboarding",
          "/partner",
          "/partner-onboarding",
        ],
      },
    ],
    sitemap: getURL("/sitemap.xml"),
    host: getURL(),
  };
}
