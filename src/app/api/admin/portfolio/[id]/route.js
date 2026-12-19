import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../../lib/admin-auth";
import { isSafeAssetPathOrHttpsUrl, isSafeHttpUrl } from "../../../../../lib/admin-utils";
import { readBoundedJson } from "../../../../../lib/http";

export const runtime = "nodejs";

const portfolioMediaSchema = z.string().trim().min(1).max(2048).refine(
  (value) => isSafeAssetPathOrHttpsUrl(value),
  "Use an https:// URL or a /images/... or /videos/... path."
);

const instagramUrlSchema = z.string().trim().max(2048).refine(
  (value) => !value || isSafeHttpUrl(value),
  "Instagram URL must start with http:// or https://"
);

const portfolioPatchSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120).optional(),
  title: z.string().trim().min(2).max(160).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  location: z.string().trim().min(2).max(100).optional(),
  year: z.string().trim().max(12).optional(),
  format: z.enum(["Reel", "Post"]).optional(),
  image_url: portfolioMediaSchema.optional(),
  video_url: z.union([portfolioMediaSchema, z.literal(""), z.null()]).optional(),
  alt_text: z.string().trim().max(280).optional(),
  instagram_url: z.union([instagramUrlSchema, z.literal(""), z.null()]).optional(),
  enquiry_category: z.string().trim().min(2).max(80).optional(),
  summary: z.string().trim().max(600).optional(),
  challenge: z.string().trim().max(1500).optional(),
  execution: z.string().trim().max(1500).optional(),
  deliverables: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
  sort_order: z.coerce.number().int().min(0).max(9999).optional(),
  is_published: z.boolean().optional()
}).strict();

const PORTFOLIO_SELECT = "id,slug,title,category,location,year,format,image_url,video_url,alt_text,instagram_url,enquiry_category,summary,challenge,execution,deliverables,sort_order,is_published,created_at,updated_at";

export async function PATCH(request, { params }) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return adminJson({ error: "Portfolio item ID is invalid." }, 400);
  }

  let body;
  try {
    body = await readBoundedJson(request, 16384);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = portfolioPatchSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return adminJson({ error: parsed.error?.issues[0]?.message || "No valid updates provided." }, 400);
  }

  const payload = { ...parsed.data, updated_at: new Date().toISOString() };
  if ("video_url" in payload) payload.video_url = payload.video_url || null;
  if ("instagram_url" in payload) payload.instagram_url = payload.instagram_url || null;

  const { data, error } = await auth.client
    .from("portfolio_items")
    .update(payload)
    .eq("id", id)
    .select(PORTFOLIO_SELECT)
    .single();

  if (error) {
    console.error("Admin portfolio update failed:", error.message);
    const message = error.code === "23505"
      ? "A case study with that slug already exists."
      : "Case study could not be updated.";
    return adminJson({ error: message }, error.code === "23505" ? 409 : 500);
  }

  return adminJson({ item: data });
}

export async function DELETE(request, { params }) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return adminJson({ error: "Portfolio item ID is invalid." }, 400);
  }

  const { error } = await auth.client
    .from("portfolio_items")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Admin portfolio delete failed:", error.message);
    return adminJson({ error: "Case study could not be deleted." }, 500);
  }

  return adminJson({ deleted: true });
}
