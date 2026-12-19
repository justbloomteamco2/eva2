import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAboutFaqs,
  buildBreadcrumbJsonLd,
  buildContactFaqs,
  buildFaqPageJsonLd,
  buildWebPageJsonLd,
  getSiteUrl,
  normalizeFaqItems,
  serializeJsonLd
} from "./seo.js";

test("getSiteUrl normalizes valid URLs and rejects invalid ones", () => {
  assert.equal(getSiteUrl("https://example.com/"), "https://example.com");
  assert.equal(getSiteUrl("https://example.com/site///"), "https://example.com/site");
  assert.equal(getSiteUrl("javascript:alert(1)"), "https://bardapureproductions.com");
  assert.equal(getSiteUrl("not-a-url"), "https://bardapureproductions.com");
  assert.equal(getSiteUrl(""), "https://bardapureproductions.com");
});

test("serializeJsonLd escapes script-breaking and HTML-sensitive characters", () => {
  const serialized = serializeJsonLd({
    answer: "</script><img src=x onerror=alert(1)>&\u2028\u2029"
  });
  assert.equal(serialized.includes("<"), false);
  assert.equal(serialized.includes(">"), false);
  assert.equal(serialized.includes("&"), false);
  assert.equal(serialized.includes("\\u003c/script\\u003e"), true);
  assert.equal(serialized.includes("\\u0026"), true);
  assert.equal(serialized.includes("\\u2028"), true);
  assert.equal(serialized.includes("\\u2029"), true);
});

test("normalizeFaqItems trims whitespace, drops incomplete items, and deduplicates", () => {
  const items = normalizeFaqItems([
    { question: "  Who are   you? ", answer: "  A creative\n production house. " },
    { question: "who are you?", answer: "Duplicate question should be ignored" },
    { question: "Missing answer", answer: "   " },
    { question: "", answer: "Missing question" },
    null
  ]);

  assert.deepEqual(items, [
    { question: "Who are you?", answer: "A creative production house." }
  ]);
});

test("buildFaqPageJsonLd creates valid Schema.org FAQPage linked to page and organization", () => {
  const schema = buildFaqPageJsonLd(
    [
      { question: "Q1?", answer: "A1." },
      { question: "", answer: "Ignored" }
    ],
    {
      siteUrl: "https://bardapureproductions.com/",
      path: "/about",
      fragment: "about-faq",
      name: "About FAQ",
      description: "Answers about working with us."
    }
  );

  assert.equal(schema["@context"], "https://schema.org");
  assert.equal(schema["@type"], "FAQPage");
  assert.equal(schema["@id"], "https://bardapureproductions.com/about#about-faq");
  assert.equal(schema.url, "https://bardapureproductions.com/about");
  assert.equal(schema.inLanguage, "en-IN");
  assert.equal(schema.publisher["@id"], "https://bardapureproductions.com/#organization");
  assert.equal(schema.about["@id"], "https://bardapureproductions.com/#organization");
  assert.equal(schema.name, "About FAQ");
  assert.equal(schema.description, "Answers about working with us.");
  assert.deepEqual(schema.mainEntity, [
    {
      "@type": "Question",
      "@id": "https://bardapureproductions.com/about#about-faq-q1",
      name: "Q1?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "A1."
      }
    }
  ]);

  assert.equal(buildFaqPageJsonLd([]), null);
});

test("buildBreadcrumbJsonLd and buildWebPageJsonLd build valid graph links", () => {
  const breadcrumbs = buildBreadcrumbJsonLd(
    [
      { name: "Home", path: "" },
      { name: "Contact", path: "/contact" }
    ],
    "https://bardapureproductions.com"
  );
  assert.equal(breadcrumbs["@type"], "BreadcrumbList");
  assert.equal(breadcrumbs.itemListElement.length, 2);
  assert.equal(breadcrumbs.itemListElement[0].position, 1);
  assert.equal(breadcrumbs.itemListElement[0].item, "https://bardapureproductions.com");
  assert.equal(breadcrumbs.itemListElement[1].position, 2);
  assert.equal(breadcrumbs.itemListElement[1].item, "https://bardapureproductions.com/contact");

  const page = buildWebPageJsonLd({
    type: "ContactPage",
    path: "/contact",
    name: "Contact Bardapure Productions®",
    description: "Get in touch",
    faqFragment: "contact-faq",
    speakableSelectors: ["#contact-faq .faq-item p"],
    siteUrl: "https://bardapureproductions.com"
  });
  assert.equal(page["@type"], "ContactPage");
  assert.deepEqual(page.mainEntity, { "@id": "https://bardapureproductions.com/contact#contact-faq" });
  assert.equal(page.about["@id"], "https://bardapureproductions.com/#organization");
  assert.deepEqual(page.speakable, {
    "@type": "SpeakableSpecification",
    cssSelector: ["#contact-faq .faq-item p"]
  });
});

test("buildAboutFaqs and buildContactFaqs dynamically reflect live site settings and services", () => {
  const aboutFaqs = buildAboutFaqs({
    site_settings: {
      founderName: "Asha Rao",
      founderRole: "Founder",
      city: "Bengaluru, Karnataka",
      email: "asha@bardapure.example",
      whatsapp: "919876543210"
    },
    services: [
      { title: "Brand activations" },
      { title: "Live events" }
    ],
    partners: ["Royal Enfield", "Aprilia"]
  });

  assert.equal(aboutFaqs.length, 6);
  assert.equal(aboutFaqs[0].answer.includes("Founder Asha Rao"), true);
  assert.equal(aboutFaqs[1].answer.includes("Bengaluru, Karnataka"), true);
  assert.equal(aboutFaqs[2].answer.includes("2 core capabilities include Brand activations and Live events."), true);
  assert.equal(aboutFaqs[3].answer.includes("Royal Enfield and Aprilia"), true);
  assert.equal(aboutFaqs[5].answer.includes("asha@bardapure.example"), true);

  const contactWithAll = buildContactFaqs({
    founderName: "Asha Rao",
    email: "hello@custom.example",
    whatsapp: "+91 99999 88888",
    city: "Pune",
    address: "FC Road"
  });
  assert.equal(contactWithAll.length, 5);
  assert.equal(contactWithAll[3].answer.includes("Chat on WhatsApp"), true);
  assert.equal(contactWithAll[3].answer.includes("hello@custom.example"), true);
  assert.equal(contactWithAll[4].answer.includes("Pune, FC Road"), true);

  const contactNoWhatsapp = buildContactFaqs({
    founderName: "Asha Rao",
    email: "only@custom.example",
    whatsapp: ""
  });
  assert.equal(contactNoWhatsapp[0].answer.includes("only@custom.example"), true);
  assert.equal(contactNoWhatsapp[3].answer.includes("WhatsApp"), false);
  assert.equal(contactNoWhatsapp[3].answer.includes("only@custom.example"), true);
});
