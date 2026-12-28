import { getURL } from "@/utils/helpers";

export const SITE_NAME = "Highland Cargo Africa";
export const SITE_TAGLINE = "Moving Anything Anywhere, Fast";
export const DEFAULT_CTA = "Request a quote or ship with Highland Cargo Africa today.";

/**
 * Builds consistent Next.js Metadata (canonical, OpenGraph, Twitter/X, WhatsApp)
 * with an optional call to action appended to the social sharing description.
 */
export function buildPageMetadata({
  title,
  description,
  cta = DEFAULT_CTA,
  badge = "Worldwide Shipping · Secure Payments",
  ctaLabel = "Request a Quote",
  path = "/",
  image,
  type = "website",
  keywords = [],
}) {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const baseDesc = (description || SITE_TAGLINE).trim();
  const fullDescription = cta && !baseDesc.includes(cta)
    ? `${baseDesc} ${cta}`.trim()
    : baseDesc;

  const ogParams = new URLSearchParams({
    title: fullTitle,
    description: baseDesc,
    badge,
    cta: ctaLabel,
  });
  const rawImage = image || getURL(`/api/og?${ogParams.toString()}`);
  const imageUrl = rawImage.startsWith("http") ? rawImage : getURL(rawImage);
  const canonicalUrl = getURL(path);

  return {
    title: fullTitle,
    description: fullDescription,
    ...(keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: fullTitle,
      description: fullDescription,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type,
      locale: "en_KE",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: fullDescription,
      images: [imageUrl],
    },
  };
}
