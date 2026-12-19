import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { formatWhatsAppUrl } from "../lib/site-content";

export default function SiteFooter({ settings }) {
  const social = settings || {};
  const whatsappUrl = formatWhatsAppUrl(social.whatsapp);
  const locationLine = [social.city, social.address].filter(Boolean).join(" · ");

  return (
    <footer className="site-footer">
      <Link className="wordmark wordmark--footer" href="/" aria-label="Bardapure Productions home">
        <Image className="wordmark__logo" src="/images/bardapure-logo.png" alt="" width={48} height={48} />
        <span className="wordmark__text"><span>BARDAPURE</span><span>PRODUCTIONS<sup>®</sup></span></span>
      </Link>
      <div className="footer-links">
        <Link href="/about">About</Link>
        <Link href="/work">Our work</Link>
        <Link href="/events">Events</Link>
        <Link href="/creators">Creators</Link>
        <Link href="/feedback">Feedback</Link>
        <Link href="/creators/ifi">IFI</Link>
        <Link href="/contact">Contact</Link>
      </div>
      <div className="footer-social">
        {social.founderName && (
          <span className="footer-leader">
            {social.founderName}{social.founderRole ? ` · ${social.founderRole}` : ""}
          </span>
        )}
        {whatsappUrl && (
          <a className="footer-whatsapp" href={whatsappUrl} target="_blank" rel="noreferrer">
            <MessageCircle size={13} aria-hidden="true" /> WhatsApp enquiry ↗
          </a>
        )}
        {social.email && <a href={`mailto:${social.email}`}>{social.email}</a>}
        {locationLine && <span className="footer-location">{locationLine}</span>}
        {social.instagram && <a href={social.instagram} target="_blank" rel="noreferrer">Instagram ↗</a>}
        {social.founderInstagram && <a href={social.founderInstagram} target="_blank" rel="noreferrer">Sagar on Instagram ↗</a>}
        <Link href="/creators">Join the creator network ↗</Link>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Bardapure Productions®</span>
        <span>Explore your ambitions · Since 2018</span>
        <span className="footer-bottom__actions">
          <Link href="/admin">Admin</Link>
          <a href="#top">Back to top ↑</a>
        </span>
      </div>
    </footer>
  );
}
