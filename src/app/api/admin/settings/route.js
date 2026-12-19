import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../lib/admin-auth";
import { readBoundedJson } from "../../../../lib/http";
import { siteContentDefaults } from "../../../../data/site-content-defaults";

export const runtime = "nodejs";

const httpsUrlOrEmpty = z.string().trim().max(500).refine(
  (value) => value === "" || value.startsWith("https://"),
  "Social links must start with https://"
);

const settingsSchema = z.object({
  email: z.union([z.string().trim().email().max(254), z.literal("")]),
  whatsapp: z.string().trim().max(24).regex(/^[0-9+\-() ]*$/, "Enter a valid WhatsApp number."),
  city: z.string().trim().max(120),
  address: z.string().trim().max(300),
  instagram: httpsUrlOrEmpty,
  founderInstagram: httpsUrlOrEmpty
}).strict();

export async function GET(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.client
    .from("site_settings")
    .select("email,whatsapp,city,address,instagram,founder_instagram,updated_at")
    .eq("id", "default")
    .maybeSingle();

  if (error) {
    console.error("Admin settings fetch failed:", error.message);
    return adminJson({ error: "Site settings table is unavailable. Run the latest Supabase migration." }, 500);
  }

  const defaults = siteContentDefaults.site_settings;
  return adminJson({
    settings: {
      email: data?.email ?? defaults.email,
      whatsapp: data?.whatsapp ?? defaults.whatsapp,
      city: data?.city ?? defaults.city,
      address: data?.address ?? defaults.address,
      instagram: data?.instagram ?? defaults.instagram,
      founderInstagram: data?.founder_instagram ?? defaults.founderInstagram,
      updatedAt: data?.updated_at || null
    }
  });
}

export async function PUT(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  let body;
  try {
    body = await readBoundedJson(request, 4096);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: parsed.error.issues[0]?.message || "Check your site settings and try again." }, 400);
  }

  const { data, error } = await auth.client
    .from("site_settings")
    .upsert({
      id: "default",
      email: parsed.data.email,
      whatsapp: parsed.data.whatsapp,
      city: parsed.data.city,
      address: parsed.data.address,
      instagram: parsed.data.instagram,
      founder_instagram: parsed.data.founderInstagram,
      updated_at: new Date().toISOString()
    })
    .select("email,whatsapp,city,address,instagram,founder_instagram,updated_at")
    .single();

  if (error) {
    console.error("Admin settings save failed:", error.message);
    return adminJson({ error: "Settings could not be saved. Run the latest Supabase migration." }, 500);
  }

  return adminJson({
    settings: {
      email: data.email,
      whatsapp: data.whatsapp,
      city: data.city,
      address: data.address,
      instagram: data.instagram,
      founderInstagram: data.founder_instagram,
      updatedAt: data.updated_at
    }
  });
}
