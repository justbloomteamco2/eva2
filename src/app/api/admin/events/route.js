import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../lib/admin-auth";
import { readBoundedJson } from "../../../../lib/http";

export const runtime = "nodejs";

const httpsUrlSchema = z.string().trim().url().max(2048).refine(
  (value) => value.startsWith("https://"),
  "Poster URL must start with https://"
);

const httpOrHttpsUrlSchema = z.string().trim().url().max(2048).refine(
  (value) => value.startsWith("https://") || value.startsWith("http://"),
  "Registration link must start with http:// or https://"
);

const eventSchema = z.object({
  title: z.string().trim().min(2).max(160),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
  city: z.string().trim().min(2).max(100),
  poster_url: z.union([httpsUrlSchema, z.literal(""), z.null()]).optional(),
  description: z.string().trim().min(5).max(2000),
  registration_type: z.enum(["free", "paid"]),
  registration_link: z.union([httpOrHttpsUrlSchema, z.literal(""), z.null()]).optional(),
  status: z.enum(["draft", "published"]).default("draft")
}).strict();

export async function GET(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.client
    .from("events")
    .select("id,title,date,city,poster_url,description,registration_type,registration_link,status,created_at,updated_at")
    .order("date", { ascending: false })
    .limit(200);

  if (error) {
    console.error("Admin events fetch failed:", error.message);
    return adminJson({ error: "Events could not be loaded." }, 500);
  }
  return adminJson({ events: data || [] });
}

export async function POST(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  let body;
  try {
    body = await readBoundedJson(request, 8192);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: parsed.error.issues[0]?.message || "Check the event details and try again." }, 400);
  }

  const payload = {
    ...parsed.data,
    poster_url: parsed.data.poster_url || null,
    registration_link: parsed.data.registration_link || null,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await auth.client
    .from("events")
    .insert(payload)
    .select("id,title,date,city,poster_url,description,registration_type,registration_link,status,created_at,updated_at")
    .single();

  if (error) {
    console.error("Admin event creation failed:", error.message);
    return adminJson({ error: "Event could not be created." }, 500);
  }

  return adminJson({ event: data }, 201);
}
