import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../../lib/admin-auth";
import { readBoundedJson } from "../../../../../lib/http";

export const runtime = "nodejs";

const httpsUrlSchema = z.string().trim().url().max(2048).refine(
  (value) => value.startsWith("https://"),
  "Poster URL must start with https://"
);

const httpOrHttpsUrlSchema = z.string().trim().url().max(2048).refine(
  (value) => value.startsWith("https://") || value.startsWith("http://"),
  "Registration link must start with http:// or https://"
);

const updateEventSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  poster_url: z.union([httpsUrlSchema, z.literal(""), z.null()]).optional(),
  description: z.string().trim().min(5).max(2000).optional(),
  registration_type: z.enum(["free", "paid"]).optional(),
  registration_link: z.union([httpOrHttpsUrlSchema, z.literal(""), z.null()]).optional(),
  status: z.enum(["draft", "published"]).optional()
}).strict();

export async function PATCH(request, { params }) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return adminJson({ error: "Event ID is invalid." }, 400);
  }

  let body;
  try {
    body = await readBoundedJson(request, 8192);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = updateEventSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: parsed.error.issues[0]?.message || "Check your event updates." }, 400);
  }

  const updates = { ...parsed.data, updated_at: new Date().toISOString() };
  if ("poster_url" in updates) updates.poster_url = updates.poster_url || null;
  if ("registration_link" in updates) updates.registration_link = updates.registration_link || null;

  const { data, error } = await auth.client
    .from("events")
    .update(updates)
    .eq("id", id)
    .select("id,title,date,city,poster_url,description,registration_type,registration_link,status,created_at,updated_at")
    .single();

  if (error) {
    console.error("Admin event update failed:", error.message);
    return adminJson({ error: "Event could not be updated." }, 500);
  }

  return adminJson({ event: data });
}

export async function DELETE(request, { params }) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return adminJson({ error: "Event ID is invalid." }, 400);
  }

  const { error } = await auth.client.from("events").delete().eq("id", id);
  if (error) {
    console.error("Admin event delete failed:", error.message);
    return adminJson({ error: "Event could not be deleted." }, 500);
  }

  return adminJson({ deleted: true });
}
