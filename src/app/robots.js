export default function robots() {
  const baseUrl = process.env.APP_URL || "https://bardapureproductions.com";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/"]
      }
    ],
    sitemap: `${baseUrl}/sitemap.xml`
  };
}
