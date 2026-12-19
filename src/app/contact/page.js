import { ArrowUpRight, MessageCircle } from "lucide-react";
import SiteFrame from "../../components/SiteFrame";
import ContactForm from "../../components/ContactForm";
import FaqAccordion from "../../components/FaqAccordion";
import JsonLdScript from "../../components/JsonLdScript";
import {
  buildBreadcrumbJsonLd,
  buildContactFaqs,
  buildFaqPageJsonLd,
  buildWebPageJsonLd
} from "../../lib/seo";
import { formatWhatsAppUrl, getPublicSiteContent } from "../../lib/site-content";

export const dynamic = "force-dynamic";

const contactDescription =
  "Start a conversation with Sagar Bardapure and team about brand partnerships, campus events, creator campaigns, and media production.";

export const metadata = {
  title: "Contact Bardapure Productions®",
  description: contactDescription,
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Bardapure Productions®",
    description: contactDescription,
    url: "/contact",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Bardapure Productions®",
    description: contactDescription
  }
};

const allowedCategories = new Set([
  "Brand partnership",
  "Event production",
  "Creator campaign",
  "Campus partnership",
  "Film / production enquiry",
  "Joining the network",
  "Something else"
]);

export default async function ContactPage({ searchParams }) {
  const params = await searchParams;
  const requestedCategory = typeof params?.category === "string" && allowedCategories.has(params.category)
    ? params.category
    : "Brand partnership";
  const requestedService = typeof params?.service === "string" ? params.service.slice(0, 80) : "";
  const content = await getPublicSiteContent();
  const settings = content.site_settings;
  const contactFaqs = buildContactFaqs(settings);
  const faqJsonLd = buildFaqPageJsonLd(contactFaqs, {
    path: "/contact",
    fragment: "contact-faq",
    name: "Contact Bardapure Productions® — Frequently Asked Questions",
    description: "Answers on enquiry response times, campaign briefs, multi-city execution, and direct WhatsApp or email contact."
  });
  const pageJsonLd = buildWebPageJsonLd({
    type: "ContactPage",
    path: "/contact",
    name: "Contact Bardapure Productions®",
    description: contactDescription,
    faqFragment: "contact-faq"
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "" },
    { name: "Contact", path: "/contact" }
  ]);
  const whatsappUrl = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi Bardapure Productions, I'd like to enquire about a ${requestedCategory.toLowerCase()}.`
  );
  const locationLine = [settings.city, settings.address].filter(Boolean).join(" · ");

  return (
    <SiteFrame>
      <JsonLdScript id="contact-page-jsonld" data={pageJsonLd} />
      <JsonLdScript id="contact-breadcrumb-jsonld" data={breadcrumbJsonLd} />
      <JsonLdScript id="contact-faq-jsonld" data={faqJsonLd} />
      <section className="contact-page section-pad">
        <span className="eyebrow">06 / Start a conversation</span>
        <div className="route-heading">
          <div><h1>Make it<br /><em>happen.</em></h1></div>
          <p>Tell us what you’re planning. We’ll connect you with the right production, campaign or talent support.</p>
        </div>
        <div className="contact-page__grid">
          <aside className="contact__details">
            <span>Reach the team.</span>
            {settings.founderName && (
              <p className="contact-leader">
                <strong>{settings.founderName}</strong>{settings.founderRole ? ` · ${settings.founderRole}` : ""}
              </p>
            )}
            {whatsappUrl && (
              <a className="button-link button-link--dark contact-whatsapp-btn" href={whatsappUrl} target="_blank" rel="noreferrer">
                <span><MessageCircle size={15} aria-hidden="true" /> Chat on WhatsApp</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
            {settings.email && <a href={`mailto:${settings.email}`}>{settings.email} <ArrowUpRight size={16} /></a>}
            {settings.instagram && <a href={settings.instagram} target="_blank" rel="noreferrer">Instagram <ArrowUpRight size={16} /></a>}
            {locationLine && <p>{locationLine}</p>}
            <p>Brand partnerships · Event production · Creator campaigns</p>
            <p>Typical reply: within 2 working days.</p>
          </aside>
          <ContactForm category={requestedCategory} service={requestedService} />
        </div>
      </section>
      <FaqAccordion
        id="contact-faq"
        eyebrow="FAQ / Before you write"
        title="Enquiry essentials."
        items={contactFaqs}
      />
    </SiteFrame>
  );
}
