import { About } from "@/components/About";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "About Us",
  description:
    "Learn how Highland Cargo Africa connects businesses and individuals across Kenya and East Africa to global markets in Dubai, China, and the UK.",
  cta: "Partner with us for fast, reliable shipping today.",
  path: "/about",
});

const AboutPage = () => (
  <main>
    <About />
  </main>
);

export default AboutPage;