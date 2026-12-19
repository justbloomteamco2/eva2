import { z } from "zod";
import { adminJson, getSupabaseAuthClient, isAllowedAdminUser } from "../../../../lib/admin-auth";
import { hasTrustedOrigin, readBoundedJson } from "../../../../lib/http";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(6).max(200)
}).strict();

export async function POST(request) {
  if (!hasTrustedOrigin(request)) {
    return adminJson({ error: "Request origin could not be verified." }, 403);
  }

  let body;
  try {
    body = await readBoundedJson(request, 2048);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: "Enter a valid email address and password." }, 400);
  }

  let authClient;
  try {
    authClient = getSupabaseAuthClient();
  } catch {
    return adminJson({
      error: "Supabase credentials are not configured in this environment. Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, and ADMIN_EMAILS."
    }, 503);
  }

  const { data, error } = await authClient.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password
  });

  if (error || !data?.session?.access_token || !data?.user) {
    return adminJson({ error: "Invalid email or password." }, 401);
  }

  if (!isAllowedAdminUser(data.user)) {
    return adminJson({ error: "This account is not listed as an admin." }, 403);
  }

  return adminJson({
    accessToken: data.session.access_token,
    user: {
      id: data.user.id,
      email: data.user.email
    }
  });
}
