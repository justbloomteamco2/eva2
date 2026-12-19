import { MessageCircle } from "lucide-react";
import { formatWhatsAppUrl } from "../lib/site-content";

export default function FloatingWhatsApp({ number }) {
  const href = formatWhatsAppUrl(
    number,
    "Hi Sagar, I'd like to discuss a campaign, event, or collaboration with Bardapure Productions."
  );
  if (!href) return null;

  return (
    <a
      className="floating-whatsapp"
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Bardapure Productions on WhatsApp"
    >
      <MessageCircle size={19} aria-hidden="true" />
      <span>WhatsApp</span>
    </a>
  );
}
