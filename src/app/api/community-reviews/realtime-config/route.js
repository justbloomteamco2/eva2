import { NextResponse } from "next/server";
import { isSupabaseRecentlyUnreachable } from "../../../../lib/supabase-admin";

export const runtime = "nodejs";

function isPlaceholderValue(value) {
  const normalized = String(value || "").toLowerCase();
  return !normalized || normalized.includes("your-project.supabase.co") || normalized.includes("replace-with-");
}

export function GET() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (isPlaceholderValue(url) || isPlaceholderValue(key) || isSupabaseRecentlyUnreachable()) {
    return NextResponse.json(
      { enabled: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
  return NextResponse.json(
    { enabled: true, url, key },
    { headers: { "Cache-Control": "no-store" } }
  );
}
