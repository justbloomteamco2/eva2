import Experience from "./Experience";
import Navbar from "./Navbar";
import SiteFooter from "./SiteFooter";
import CommunityReviews from "./CommunityReviews";
import FloatingWhatsApp from "./FloatingWhatsApp";
import { getPublicSiteContent } from "../lib/site-content";

export default async function SiteFrame({ children }) {
  const content = await getPublicSiteContent();
  return (
    <>
      <Experience />
      <Navbar />
      <main id="top">{children}</main>
      <CommunityReviews />
      <SiteFooter settings={content.site_settings} />
      <FloatingWhatsApp number={content.site_settings.whatsapp} />
    </>
  );
}
