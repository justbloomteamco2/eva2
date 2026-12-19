import { NextResponse } from "next/server";
import { getIndiaCalendarDate } from "../../../lib/dates";
import {
  clearSupabaseUnreachable,
  getSupabaseAdmin,
  isNetworkFetchError,
  isSupabaseRecentlyUnreachable,
  markSupabaseUnreachable
} from "../../../lib/supabase-admin";

export const runtime = "nodejs";

function emptyEventsResponse({ page, pageSize, view }) {
  return NextResponse.json({
    events: [],
    page,
    pageSize,
    total: 0,
    totalPages: 0,
    view,
    unavailable: true
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request) {
  const searchParams = new URL(request.url).searchParams;
  const view = searchParams.get("view") || "upcoming";
  const rawPage = searchParams.get("page") || "1";
  const page = Number(rawPage);
  if (!["upcoming", "archive"].includes(view)) {
    return NextResponse.json({ error: "View must be upcoming or archive." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (!Number.isSafeInteger(page) || page < 1) {
    return NextResponse.json({ error: "Page must be a positive integer." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const pageSize = 20;
  const from = (page - 1) * pageSize;
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(from + pageSize - 1)) {
    return NextResponse.json({ error: "Page is out of range." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  if (isSupabaseRecentlyUnreachable()) {
    return emptyEventsResponse({ page, pageSize, view });
  }

  try {
    const client = getSupabaseAdmin();
    const today = getIndiaCalendarDate();
    let query = client.from("events")
      .select("id,title,date,city,poster_url,description,registration_type,registration_link", { count: "exact" })
      .eq("status", "published");
    query = view === "archive" ? query.lt("date", today) : query.gte("date", today);
    const { data, count, error } = await query
      .order("date", { ascending: view === "upcoming" })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) {
      if (isNetworkFetchError(error)) {
        markSupabaseUnreachable();
        return emptyEventsResponse({ page, pageSize, view });
      }
      throw new Error(`Public event list failed: ${error.message}`);
    }
    clearSupabaseUnreachable();
    return NextResponse.json({
      events: data || [],
      page,
      pageSize,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / pageSize),
      view
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (isNetworkFetchError(error) || String(error?.message || "").includes("must be configured")) {
      if (isNetworkFetchError(error)) markSupabaseUnreachable();
      return emptyEventsResponse({ page, pageSize, view });
    }
    console.warn("Public event listing unavailable:", error.message);
    return emptyEventsResponse({ page, pageSize, view });
  }
}
