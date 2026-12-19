export function escapeCsvCell(value) {
  const raw = Array.isArray(value)
    ? value.join("; ")
    : value === null || value === undefined
      ? ""
      : String(value);
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const safe = /^[\s]*[=+\-@\t\r]/.test(normalized) ? `'${normalized}` : normalized;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCsvDocument(columns, rows) {
  const header = columns.map((col) => escapeCsvCell(col.label)).join(",");
  const body = (rows || []).map((row) =>
    columns.map((col) => escapeCsvCell(row?.[col.key])).join(",")
  );
  return [header, ...body].join("\r\n");
}

export function isSafeHttpUrl(value) {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeAssetPathOrHttpsUrl(value) {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.startsWith("/images/") || trimmed.startsWith("/videos/")) {
    return !trimmed.includes("..");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeStoragePath(value) {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 512) return false;
  if (trimmed.startsWith("/") || trimmed.includes("\\") || trimmed.includes("..")) {
    return false;
  }
  return true;
}

export function mapPortfolioRow(row) {
  if (!row || !row.slug || !row.title) return null;
  const deliverables = Array.isArray(row.deliverables)
    ? row.deliverables.map((item) => String(item).trim()).filter(Boolean)
    : [];
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category || "Campaign",
    location: row.location || "India",
    year: row.year || "",
    format: row.format === "Post" ? "Post" : "Reel",
    image: isSafeAssetPathOrHttpsUrl(row.image_url) ? row.image_url : "/images/instagram/royal-enfield-flying-flea-ride.jpg",
    video: row.video_url && isSafeAssetPathOrHttpsUrl(row.video_url) ? row.video_url : "",
    alt: row.alt_text || `${row.title} campaign visual`,
    href: isSafeHttpUrl(row.instagram_url) ? row.instagram_url : "https://www.instagram.com/bardapure_production_official/",
    enquiryCategory: row.enquiry_category || "Brand partnership",
    summary: row.summary || "",
    challenge: row.challenge || "",
    execution: row.execution || "",
    deliverables
  };
}

export function getLeadCsvColumns(type) {
  if (type === "enquiries") {
    return [
      { key: "created_at", label: "Submitted At" },
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "organisation", label: "Organisation" },
      { key: "category", label: "Category" },
      { key: "status", label: "Status" },
      { key: "message", label: "Message" }
    ];
  }
  if (type === "creators") {
    return [
      { key: "created_at", label: "Submitted At" },
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
      { key: "city", label: "City" },
      { key: "age", label: "Age" },
      { key: "category", label: "Category" },
      { key: "audience_size", label: "Audience Size" },
      { key: "instagram", label: "Instagram" },
      { key: "portfolio", label: "Portfolio" },
      { key: "languages", label: "Languages" },
      { key: "skills", label: "Skills" },
      { key: "interests", label: "Interests" },
      { key: "status", label: "Status" }
    ];
  }
  if (type === "ifi" || type === "meetup") {
    return [
      { key: "created_at", label: "Submitted At" },
      { key: "reference_number", label: "Reference Number" },
      { key: "full_name", label: "Full Name" },
      { key: "date_of_birth", label: "Date of Birth" },
      { key: "gender", label: "Gender" },
      { key: "phone", label: "Phone" },
      { key: "whatsapp", label: "WhatsApp" },
      { key: "email", label: "Email" },
      { key: "city", label: "City" },
      { key: "state", label: "State" },
      { key: "category", label: "Category" },
      { key: "instagram", label: "Instagram" },
      { key: "youtube", label: "YouTube" },
      { key: "portfolio", label: "Portfolio" },
      { key: "key_skills", label: "Key Skills" },
      { key: "about", label: "About" },
      { key: "preferred_city", label: "Preferred City" },
      { key: "preferred_meetup_date", label: "Preferred Date" },
      { key: "collaboration_interests", label: "Collaboration Interests" },
      { key: "heard_from", label: "Heard From" },
      { key: "registration_status", label: "Registration Status" },
      { key: "payment_status", label: "Payment Status" }
    ];
  }
  return [
    { key: "created_at", label: "Submitted At" },
    { key: "feedback_type", label: "Type" },
    { key: "name", label: "Name" },
    { key: "attendee_email", label: "Email" },
    { key: "attendee_phone", label: "Phone" },
    { key: "client_project", label: "Client / Project" },
    { key: "event", label: "Event" },
    { key: "event_date", label: "Event Date" },
    { key: "rating", label: "Rating" },
    { key: "would_attend_again", label: "Would Attend Again" },
    { key: "what_went_well", label: "What Went Well" },
    { key: "what_to_improve", label: "What To Improve" },
    { key: "message", label: "Message" },
    { key: "status", label: "Status" }
  ];
}
