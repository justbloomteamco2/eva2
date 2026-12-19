import SiteFrame from "../../components/SiteFrame";
import { AboutStory } from "../../components/AboutStory";
import ServicesSection from "../../components/ServicesSection";
import PartnerMarquee from "../../components/PartnerMarquee";
import ReachStats from "../../components/ReachStats";
import FaqAccordion from "../../components/FaqAccordion";
import JsonLdScript from "../../components/JsonLdScript";
import {
  buildAboutFaqs,
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildWebPageJsonLd
} from "../../lib/seo";
import { getPublicSiteContent } from "../../lib/site-content";

export const dynamic = "force-dynamic";

const aboutDescription =
  "Founded in 2018 by CEO Sagar Bardapure, Bardapure Productions delivers brand activations, events, and creator campaigns across India.";

export const metadata = {
  title: "About Bardapure Productions®",
  description: aboutDescription,
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Bardapure Productions®",
    description: aboutDescription,
    url: "/about",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "About Bardapure Productions®",
    description: aboutDescription
  }
};

export default async function AboutPage() {
  const content = await getPublicSiteContent();
  const aboutFaqs = buildAboutFaqs(content);
  const faqJsonLd = buildFaqPageJsonLd(aboutFaqs, {
    path: "/about",
    fragment: "about-faq",
    name: "About Bardapure Productions® — Frequently Asked Questions",
    description: "Answers about our founder, cities covered, services, brand collaborations, and creator opportunities."
  });
  const pageJsonLd = buildWebPageJsonLd({
    type: "AboutPage",
    path: "/about",
    name: "About Bardapure Productions®",
    description: aboutDescription,
    faqFragment: "about-faq",
    speakableSelectors: ["#about-faq .faq-item h3 button span", "#about-faq .faq-item [role=\"region\"] p"]
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "" },
    { name: "About", path: "/about" }
  ]);

  return (
    <SiteFrame>
      <JsonLdScript id="about-page-jsonld" data={pageJsonLd} />
      <JsonLdScript id="about-breadcrumb-jsonld" data={breadcrumbJsonLd} />
      <JsonLdScript id="about-faq-jsonld" data={faqJsonLd} />
      <AboutStory content={content.about} />
      <PartnerMarquee partners={content.partners} />
      <ServicesSection items={content.services} />
      <ReachStats content={content.achievements} />
      <FaqAccordion
        id="about-faq"
        eyebrow="FAQ / Good to know"
        title="About working with us."
        items={aboutFaqs}
      />
    </SiteFrame>
  );
}
