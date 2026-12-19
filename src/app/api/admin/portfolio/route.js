import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../lib/admin-auth";
import { isSafeAssetPathOrHttpsUrl, isSafeHttpUrl } from "../../../../lib/admin-utils";
import { readBoundedJson } from "../../../../lib/http";

export const runtime = "nodejs";

const portfolioMediaSchema = z.string().trim().min(1).max(2048).refine(
  (value) => isSafeAssetPathOrHttpsUrl(value),
  "Use an https:// URL or a /images/... or /videos/... path."
);

const instagramUrlSchema = z.string().trim().max(2048).refine(
  (value) => !value || isSafeHttpUrl(value),
  "Instagram URL must start with http:// or https://"
);

export const portfolioSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers, and hyphens.").max(120),
  title: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(100).default("India"),
  year: z.string().trim().max(12).default(""),
  format: z.enum(["Reel", "Post"]).default("Reel"),
  image_url: portfolioMediaSchema,
  video_url: z.union([portfolioMediaSchema, z.literal(""), z.null()]).optional(),
  alt_text: z.string().trim().max(280).default(""),
  instagram_url: z.union([instagramUrlSchema, z.literal(""), z.null()]).optional(),
  enquiry_category: z.string().trim().min(2).max(80).default("Brand partnership"),
  summary: z.string().trim().max(600).default(""),
  challenge: z.string().trim().max(1500).default(""),
  execution: z.string().trim().max(1500).default(""),
  deliverables: z.array(z.string().trim().min(1).max(100)).max(20).default([]),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_published: z.boolean().default(true)
}).strict();

const PORTFOLIO_SELECT = "id,slug,title,category,location,year,format,image_url,video_url,alt_text,instagram_url,enquiry_category,summary,challenge,execution,deliverables,sort_order,is_published,created_at,updated_at";

export async function GET(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.client
    .from("portfolio_items")
    .select(PORTFOLIO_SELECT)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(120);

  if (error) {
    console.error("Admin portfolio fetch failed:", error.message);
    return adminJson({ error: "Portfolio items could not be loaded. Run the portfolio_items SQL migration first." }, 500);
  }

  return adminJson({ items: data || [] });
}

export async function POST(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  let body;
  try {
    body = await readBoundedJson(request, 16384);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = portfolioSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: parsed.error.issues[0]?.message || "Check the case study details and try again." }, 400);
  }

  const payload = {
    ...parsed.data,
    video_url: parsed.data.video_url || null,
    instagram_url: parsed.data.instagram_url || null,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await auth.client
    .from("portfolio_items")
    .insert(payload)
    .select(PORTFOLIO_SELECT)
    .single();

  if (error) {
    console.error("Admin portfolio create failed:", error.message);
    const message = error.code === "23505"
      ? "A case study with that slug already exists."
      : "Case study could not be created.";
    return adminJson({ error: message }, error.code === "23505" ? 409 : 500);
  }

  return adminJson({ item: data }, 201);
}
