import { Contact } from "@/components/Contact";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Contact Us",
  description:
    "Reach Highland Cargo Africa in Nairobi, Kenya or call +254 707 126 666 for cargo tracking, procurement, and shipping quotes.",
  cta: "Contact our logistics team today.",
  path: "/contact",
});

const ContactPage = () => (
  <main>
    <Contact />
  </main>
);

export default ContactPage;
