import { Services } from "@/components/Services";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Shipping & Logistics Services",
  description:
    "Air freight, sea freight, customs clearance, warehousing, and door-to-door delivery from Dubai, China, and the UK to Kenya and East Africa.",
  cta: "Get a shipping quote or book your cargo today.",
  path: "/services",
  keywords: [
    "air freight Kenya",
    "sea freight Mombasa",
    "customs clearance Nairobi",
    "warehousing East Africa",
  ],
});

const ServicesPage = () => (
  <main>
    <Services />
  </main>
);

export default ServicesPage;