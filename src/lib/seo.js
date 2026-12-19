const DEFAULT_SITE_URL = "https://bardapureproductions.com";

export function getSiteUrl(rawUrl = process.env.APP_URL) {
  const candidate = String(rawUrl || "").trim();
  if (!candidate) return DEFAULT_SITE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function serializeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function cleanText(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeFaqItems(items = []) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const normalized = [];

  for (const item of items) {
    const question = cleanText(item?.question);
    const answer = cleanText(item?.answer);
    if (!question || !answer) continue;

    const key = question.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    normalized.push({ question, answer });
  }

  return normalized;
}

export function buildFaqPageJsonLd(
  items,
  {
    siteUrl = getSiteUrl(),
    path = "",
    fragment = "faq",
    name = "",
    description = "",
    inLanguage = "en-IN"
  } = {}
) {
  const normalized = normalizeFaqItems(items);
  if (!normalized.length) return null;

  const base = getSiteUrl(siteUrl);
  const normalizedPath = path ? `/${String(path).replace(/^\/+/, "")}` : "";
  const pageUrl = `${base}${normalizedPath}`;
  const cleanFragment = String(fragment || "faq").replace(/^#+/, "");

  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${pageUrl}#${cleanFragment}`,
    url: pageUrl,
    inLanguage,
    about: {
      "@type": "Organization",
      "@id": `${base}/#organization`,
      name: "Bardapure Productions®",
      url: base
    },
    publisher: {
      "@type": "Organization",
      "@id": `${base}/#organization`,
      name: "Bardapure Productions®",
      url: base
    },
    mainEntity: normalized.map((item, index) => ({
      "@type": "Question",
      "@id": `${pageUrl}#${cleanFragment}-q${index + 1}`,
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer
      }
    }))
  };

  if (cleanText(name)) schema.name = cleanText(name);
  if (cleanText(description)) schema.description = cleanText(description);

  return schema;
}

export function buildBreadcrumbJsonLd(trail = [], siteUrl = getSiteUrl()) {
  if (!Array.isArray(trail) || !trail.length) return null;
  const base = getSiteUrl(siteUrl);

  const itemListElement = trail
    .map((entry) => ({
      name: cleanText(entry?.name),
      path: typeof entry?.path === "string" ? entry.path : ""
    }))
    .filter((entry) => entry.name)
    .map((entry, index) => {
      const normalizedPath = entry.path ? `/${entry.path.replace(/^\/+/, "")}` : "";
      return {
        "@type": "ListItem",
        position: index + 1,
        name: entry.name,
        item: `${base}${normalizedPath}`
      };
    });

  if (!itemListElement.length) return null;

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement
  };
}

export function buildWebPageJsonLd({
  type = "WebPage",
  path = "",
  name = "",
  description = "",
  faqFragment = "",
  speakableSelectors = [],
  siteUrl = getSiteUrl(),
  inLanguage = "en-IN"
} = {}) {
  const base = getSiteUrl(siteUrl);
  const normalizedPath = path ? `/${String(path).replace(/^\/+/, "")}` : "";
  const pageUrl = `${base}${normalizedPath}`;

  const schema = {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    inLanguage,
    isPartOf: {
      "@type": "WebSite",
      "@id": `${base}/#website`,
      name: "Bardapure Productions®",
      url: base
    },
    about: {
      "@type": "Organization",
      "@id": `${base}/#organization`,
      name: "Bardapure Productions®",
      url: base
    }
  };

  if (cleanText(name)) schema.name = cleanText(name);
  if (cleanText(description)) schema.description = cleanText(description);
  if (cleanText(faqFragment)) {
    schema.mainEntity = { "@id": `${pageUrl}#${String(faqFragment).replace(/^#+/, "")}` };
  }
  const selectors = Array.isArray(speakableSelectors)
    ? speakableSelectors.map(cleanText).filter(Boolean)
    : [];
  if (selectors.length > 0) {
    schema.speakable = {
      "@type": "SpeakableSpecification",
      cssSelector: selectors
    };
  }

  return schema;
}

function formatList(values) {
  const list = values.map(cleanText).filter(Boolean);
  if (list.length === 0) return "";
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;
}

export function buildAboutFaqs(content = {}) {
  const settings = content?.site_settings || {};
  const founderName = cleanText(settings.founderName) || "Sagar Bardapure";
  const founderRole = cleanText(settings.founderRole) || "CEO";
  const baseCity = cleanText(settings.city) || "Bidar, Karnataka";
  const serviceTitles = Array.isArray(content?.services)
    ? content.services.map((item) => cleanText(item?.title)).filter(Boolean)
    : [];
  const partners = Array.isArray(content?.partners)
    ? content.partners.map((item) => cleanText(item)).filter(Boolean)
    : [];

  const servicesSummary = serviceTitles.length
    ? `Our ${serviceTitles.length} core capabilities include ${formatList(serviceTitles)}.`
    : "We cover brand activations, event management, advertising & branding, media production, talent management, influencer marketing, fashion & modelling, and film production support.";

  const faqs = [
    {
      question: "Who founded Bardapure Productions?",
      answer: `Bardapure Productions® was founded in 2018 and is led by ${founderRole} ${founderName}, bringing together creators, production crews, brands, and campuses across India.`
    },
    {
      question: "Which cities does Bardapure Productions cover?",
      answer: `We are rooted in ${baseCity} and actively execute campaigns and live events across Bengaluru, Hyderabad, Mumbai, Delhi, Pune, Ahmedabad, Hubballi–Dharwad, and beyond.`
    },
    {
      question: "What services do you provide under one roof?",
      answer: servicesSummary
    }
  ];

  if (partners.length > 0) {
    faqs.push({
      question: "Which brands has Bardapure Productions collaborated with?",
      answer: `We have partnered with and supported campaigns for brands and initiatives including ${formatList(partners)}.`
    });
  }

  const email = cleanText(settings.email);
  const whatsappDigits = String(settings.whatsapp || "").replace(/\D/g, "");
  const hasWhatsapp = whatsappDigits.length >= 8 && whatsappDigits.length <= 15;
  const bookingContact = hasWhatsapp && email
    ? `or reach ${founderName} directly via WhatsApp or ${email}`
    : email
      ? `or email ${founderName} directly at ${email}`
      : hasWhatsapp
        ? `or reach ${founderName} directly on WhatsApp`
        : "and our production team will respond within two working days";

  faqs.push(
    {
      question: "How can emerging creators or models collaborate with Bardapure?",
      answer: "Apply through the Creator Network page, register for India's Face Icon (IFI), or join a Bardapure Creator Meet-Up to be considered for shoots, brand campaigns, and live events."
    },
    {
      question: "How can brands or colleges book Bardapure Productions for a campaign or event?",
      answer: `Share your city, timeline, and goals using the guided brief builder on our Contact page, ${bookingContact}.`
    }
  );

  return normalizeFaqItems(faqs);
}

export function buildContactFaqs(settings = {}) {
  const founderName = cleanText(settings?.founderName) || "Sagar Bardapure";
  const email = cleanText(settings?.email);
  const whatsappDigits = String(settings?.whatsapp || "").replace(/\D/g, "");
  const hasWhatsapp = whatsappDigits.length >= 8 && whatsappDigits.length <= 15;
  const locationParts = [cleanText(settings?.city), cleanText(settings?.address)].filter(Boolean);
  const locationLabel = locationParts.length ? locationParts.join(", ") : "Bidar, Karnataka";

  const quickReplyLine = hasWhatsapp
    ? "For urgent event or campaign dates, you can reach us faster using the WhatsApp enquiry button on this page."
    : email
      ? `For urgent event or campaign dates, email us directly at ${email}.`
      : "For urgent event or campaign dates, share your timeline in the enquiry form so our team can prioritize your brief.";

  let directContactAnswer = "Use the enquiry form on this page with your name, city, and brief so our production team can respond directly.";
  if (hasWhatsapp && email) {
    directContactAnswer = `Yes—click Chat on WhatsApp to open a pre-filled conversation with ${founderName} or email ${email} directly.`;
  } else if (hasWhatsapp) {
    directContactAnswer = `Yes—click Chat on WhatsApp to open a pre-filled conversation with ${founderName} directly.`;
  } else if (email) {
    directContactAnswer = `Yes—email ${founderName} and the team directly at ${email}.`;
  }

  return normalizeFaqItems([
    {
      question: "How quickly does the Bardapure team respond to enquiries?",
      answer: `We typically reply within two working days. ${quickReplyLine}`
    },
    {
      question: "What should I include in a brand or campus brief?",
      answer: "Share your target city, tentative dates, approximate budget range, and preferred deliverables. Use the Guided brief builder inside the form to structure everything in seconds."
    },
    {
      question: "Do you handle multi-city activations and college tours?",
      answer: "Yes. We manage on-ground crews, local permissions, talent coordination, and recap production across Tier 1 and Tier 2 cities in India."
    },
    {
      question: "Can I contact you directly without filling out a long form?",
      answer: directContactAnswer
    },
    {
      question: "Where is Bardapure Productions based and what projects can I enquire about?",
      answer: `Our home base is ${locationLabel}, and we welcome enquiries for brand partnerships, event production, creator campaigns, campus partnerships, film or production support, and joining the creator network.`
    }
  ]);
}
