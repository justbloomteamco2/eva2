import "./globals.css";
import ToastProvider from "../components/ToastProvider";
import JsonLdScript from "../components/JsonLdScript";
import { getSiteUrl } from "../lib/seo";

const siteUrl = getSiteUrl();

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Bardapure Productions® – Brand Activations, Events & Creators",
    template: "%s | Bardapure Productions®"
  },
  description:
    "Independent creative production house founded in 2018. Brand activations, campus campaigns, live events, media production, and creator talent across India.",
  openGraph: {
    title: "Bardapure Productions® – Brand Activations, Events & Creators",
    description:
      "Brand activations, campus campaigns, live events, media production, and creator talent across India since 2018.",
    type: "website",
    siteName: "Bardapure Productions®",
    images: [
      {
        url: "/images/instagram/blackberry-campus-campaign.jpg",
        width: 1200,
        height: 630,
        alt: "Bardapure Productions campaign activation showcase"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Bardapure Productions® – Brand Activations, Events & Creators",
    description:
      "Brand activations, campus campaigns, live events, media production, and creator talent across India since 2018.",
    images: ["/images/instagram/blackberry-campus-campaign.jpg"]
  }
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteUrl}/#organization`,
  name: "Bardapure Productions",
  alternateName: "Bardapure Productions®",
  url: siteUrl,
  logo: `${siteUrl}/images/bardapure-logo.png`,
  foundingDate: "2018",
  description:
    "Independent creative production house working across brand activations, campus experiences, live events, media production, and creator management in India.",
  email: "sbsagarbardapure@gmail.com",
  telephone: "+919480495178",
  founder: {
    "@type": "Person",
    name: "Sagar Bardapure",
    jobTitle: "CEO"
  },
  areaServed: [
    "Bengaluru",
    "Hyderabad",
    "Mumbai",
    "Delhi",
    "Pune",
    "Ahmedabad",
    "Bidar",
    "India"
  ],
  sameAs: [
    "https://www.instagram.com/bardapure_production_official/",
    "https://www.instagram.com/sagar_bardapure_official/"
  ]
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${siteUrl}/#website`,
  name: "Bardapure Productions®",
  url: siteUrl,
  inLanguage: "en-IN",
  publisher: { "@id": `${siteUrl}/#organization` }
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("bp-theme");document.documentElement.dataset.theme=t==="dark"?"dark":"cream";}catch(e){document.documentElement.dataset.theme="cream";}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <JsonLdScript id="organization-jsonld" data={organizationJsonLd} />
        <JsonLdScript id="website-jsonld" data={websiteJsonLd} />
      </head>
      <body><ToastProvider>{children}</ToastProvider></body>
    </html>
  );
}
