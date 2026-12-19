import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import SiteFrame from "../../../components/SiteFrame";
import ButtonLink from "../../../components/ButtonLink";
import { getPublicSiteContent } from "../../../lib/site-content";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const content = await getPublicSiteContent();
  const project = content.portfolio.find((item) => item.slug === slug);
  if (!project) return { title: "Campaign not found" };
  return {
    title: project.title,
    description: project.summary,
    openGraph: {
      title: `${project.title} — Bardapure Productions®`,
      description: project.summary,
      type: "article",
      images: project.image ? [{ url: project.image, alt: project.alt }] : undefined
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} — Bardapure Productions®`,
      description: project.summary,
      images: project.image ? [project.image] : undefined
    }
  };
}

export default async function CaseStudyPage({ params }) {
  const { slug } = await params;
  const content = await getPublicSiteContent();
  const currentIndex = content.portfolio.findIndex((item) => item.slug === slug);
  if (currentIndex === -1) notFound();

  const project = content.portfolio[currentIndex];
  const nextProjects = content.portfolio
    .filter((item) => item.slug !== slug)
    .slice(0, 3);
  const contactHref = `/contact?category=${encodeURIComponent(project.enquiryCategory || "Brand partnership")}&service=${encodeURIComponent(project.title)}`;
  const siteUrl = process.env.APP_URL || "https://bardapureproductions.com";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.summary,
    genre: project.category,
    datePublished: project.year || "2026",
    locationCreated: project.location,
    image: project.image?.startsWith("http") ? project.image : `${siteUrl}${project.image}`,
    creator: {
      "@type": "Organization",
      name: "Bardapure Productions®"
    }
  };

  return (
    <SiteFrame>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article className="case-study section-pad">
        <Link className="text-link case-study__back" href="/work">
          <ArrowLeft size={15} aria-hidden="true" /> All work
        </Link>

        <header className="case-study__header">
          <span className="eyebrow">{project.category} · {project.location}</span>
          <h1>{project.title}</h1>
          <p className="case-study__summary">{project.summary}</p>
          <div className="case-study__actions">
            <ButtonLink href={contactHref} variant="dark">Plan a similar project</ButtonLink>
            <a className="button-link button-link--light case-study__external" href={project.href} target="_blank" rel="noreferrer">
              <span>Watch on Instagram</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </header>

        <dl className="case-study__meta">
          <div><dt>Category</dt><dd>{project.category}</dd></div>
          <div><dt>Location</dt><dd>{project.location}</dd></div>
          <div><dt>Format</dt><dd>{project.format}</dd></div>
          <div><dt>Year</dt><dd>{project.year || "2026"}</dd></div>
        </dl>

        <div className="case-study__media">
          {project.video ? (
            <video
              controls
              playsInline
              preload="metadata"
              poster={project.image}
              aria-label={`${project.title} campaign highlight video`}
            >
              <source src={project.video} type="video/mp4" />
            </video>
          ) : (
            <div className="case-study__image-wrap">
              <Image
                src={project.image}
                alt={project.alt}
                fill
                sizes="(max-width: 900px) 100vw, 1200px"
                priority
                unoptimized
              />
            </div>
          )}
        </div>

        <div className="case-study__story">
          <section>
            <span className="eyebrow">01 / The brief</span>
            <h2>What needed to happen.</h2>
            <p>{project.challenge}</p>
          </section>
          <section>
            <span className="eyebrow">02 / On the ground</span>
            <h2>How we delivered it.</h2>
            <p>{project.execution}</p>
          </section>
          <section className="case-study__deliverables">
            <span className="eyebrow">03 / Deliverables</span>
            <ul>
              {(project.deliverables || []).map((item) => (
                <li key={item}><Check size={15} aria-hidden="true" /><span>{item}</span></li>
              ))}
            </ul>
          </section>
        </div>

        <section className="case-study__more" aria-labelledby="case-study-more-title">
          <div className="case-study__more-head">
            <h2 id="case-study-more-title">More from the <em>field.</em></h2>
            <Link className="text-link" href="/work">View all campaigns <ArrowUpRight size={15} /></Link>
          </div>
          <div className="case-study__more-grid">
            {nextProjects.map((item) => (
              <Link className="case-study__more-card" href={`/work/${item.slug}`} key={item.slug}>
                <div className="case-study__more-image">
                  <Image src={item.image} alt={item.alt} fill sizes="(max-width: 640px) 100vw, 33vw" unoptimized />
                </div>
                <span className="eyebrow">{item.category}</span>
                <strong>{item.title}</strong>
                <small>{item.location} <ArrowUpRight size={13} aria-hidden="true" /></small>
              </Link>
            ))}
          </div>
        </section>
      </article>
    </SiteFrame>
  );
}
