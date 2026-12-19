import Link from "next/link";
import { ArrowUpRight, Target, PartyPopper, Megaphone, Clapperboard, Users, Smartphone, Camera, Film } from "lucide-react";
import SectionIntro from "./SectionIntro";
import MotionReveal from "./MotionReveal";

const serviceIcons = [Target, PartyPopper, Megaphone, Clapperboard, Users, Smartphone, Camera, Film];

const serviceCategoryMap = {
  "Brand activations": "Brand partnership",
  "Event management": "Event production",
  "Advertising & branding": "Brand partnership",
  "Media production": "Film / production enquiry",
  "Talent management": "Creator campaign",
  "Influencer marketing": "Creator campaign",
  "Fashion & modelling": "Creator campaign",
  "Film & creative production": "Film / production enquiry"
};

export default function ServicesSection({ items, compact = false }) {
  const visibleServices = compact ? items.slice(0, 4) : items;
  return (
    <section className="services section-pad" id="services">
      <SectionIntro eyebrow="What we do" title={<>Ideas into<br /><em>experience.</em></>} note="Click any service to start a tailored project brief." />
      <div className="service-list">
        {visibleServices.map((service, index) => {
          const Icon = serviceIcons[index % serviceIcons.length];
          const enquiryCategory = serviceCategoryMap[service.title] || "Brand partnership";
          const href = `/contact?category=${encodeURIComponent(enquiryCategory)}&service=${encodeURIComponent(service.title)}`;
          return (
            <MotionReveal as="div" key={service.number} delay={index * 0.06} className="service-row-wrap">
              <Link className="service-row" href={href} aria-label={`Enquire about ${service.title}`}>
                <span className="service-row__number">{service.number}</span>
                <Icon className="service-row__icon" aria-hidden="true" />
                <div className="service-row__copy">
                  <h3>{service.title}</h3>
                  <p>{service.description.split(".")[0]}.</p>
                </div>
                <ArrowUpRight className="service-row__arrow" aria-hidden="true" />
              </Link>
            </MotionReveal>
          );
        })}
      </div>
      <div className="service-special"><span className="eyebrow">Specialist projects</span><p>Indian Air Force · UFO film distribution · Events</p></div>
    </section>
  );
}
