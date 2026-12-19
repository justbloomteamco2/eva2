import { serializeJsonLd } from "../lib/seo";

export default function JsonLdScript({ data, id }) {
  if (!data) return null;
  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
