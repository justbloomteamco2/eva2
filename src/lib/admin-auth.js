import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "./supabase-admin";

export function adminJson(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

export function getSupabaseAuthClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or SUPABASE_ANON_KEY) must be configured.");
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}

export function isAllowedAdminUser(user) {
  if (!user) return false;
  if (user.app_metadata?.role === "admin") return true;

  const rawAllowlist = [process.env.ADMIN_EMAILS, process.env.ADMIN_EMAIL]
    .filter(Boolean)
    .join(",");
  const allowedEmails = rawAllowlist
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!allowedEmails.length) return false;
  return Boolean(user.email && allowedEmails.includes(user.email.toLowerCase()));
}

export function extractBearerToken(request) {
  const header = request.headers.get("authorization") || "";
  if (!header.toLowerCase().startsWith("bearer ")) return "";
  return header.slice(7).trim();
}

export async function verifyAdminRequest(request) {
  let client;
  try {
    client = getSupabaseAdmin();
  } catch {
    return {
      ok: false,
      response: adminJson({ error: "Admin dashboard requires Supabase environment variables to be configured." }, 503)
    };
  }

  const token = extractBearerToken(request);
  if (!token) {
    return { ok: false, response: adminJson({ error: "Sign in required." }, 401) };
  }

  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) {
    return { ok: false, response: adminJson({ error: "Your session has expired. Please sign in again." }, 401) };
  }

  if (!isAllowedAdminUser(data.user)) {
    return {
      ok: false,
      response: adminJson({ error: "This account is not authorized to access the admin dashboard." }, 403)
    };
  }

  return { ok: true, user: data.user, client };
}
