import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  allowRateLimitedRequest,
  clearSupabaseUnreachable,
  getSupabaseAdmin,
  isNetworkFetchError,
  isSupabaseRecentlyUnreachable,
  markSupabaseUnreachable
} from "../../../lib/supabase-admin";
import { hasTrustedOrigin, readBoundedJson } from "../../../lib/http";
import { rankCommunityReviews } from "../../../lib/community-review-ranking";

export const runtime = "nodejs";

const COOKIE_NAME = "community_voter";
const categories = ["Community", "Photography", "Events", "Talent"];
const reviewSchema = z.object({
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  category: z.enum(categories),
  quote: z.string().trim().min(5).max(500)
}).strict();

// Matches the illustrative sample rows defined in supabase/schema.sql.
const sampleReviews = [
  {
    id: "b0000000-0000-4000-8000-000000000001",
    name: "Riya",
    city: "Pune",
    category: "Talent",
    quote: "Bardapure team helped me get my first brand shoot!",
    likes: 0,
    isSample: true,
    createdAt: "2026-09-29T07:45:00.000Z",
    replies: []
  },
  {
    id: "b0000000-0000-4000-8000-000000000002",
    name: "Aman",
    city: "Nagpur",
    category: "Community",
    quote: "They support real talent, not just followers",
    likes: 0,
    isSample: true,
    createdAt: "2026-09-29T07:44:00.000Z",
    replies: []
  },
  {
    id: "b0000000-0000-4000-8000-000000000003",
    name: "Sneha",
    city: "Mumbai",
    category: "Events",
    quote: "Campus event was very well managed",
    likes: 0,
    isSample: true,
    createdAt: "2026-09-29T07:43:00.000Z",
    replies: []
  },
  {
    id: "b0000000-0000-4000-8000-000000000004",
    name: "Karan",
    city: "Delhi",
    category: "Talent",
    quote: "IFI platform is genuine and supportive",
    likes: 0,
    isSample: true,
    createdAt: "2026-09-29T07:42:00.000Z",
    replies: []
  },
  {
    id: "b0000000-0000-4000-8000-000000000005",
    name: "Anjali",
    city: "Hyderabad",
    category: "Photography",
    quote: "They support Marathi artists too, loved it",
    likes: 0,
    isSample: true,
    createdAt: "2026-09-29T07:41:00.000Z",
    replies: []
  }
];

function voterIdFromRequest(request) {
  const value = request.cookies?.get(COOKIE_NAME)?.value
    || request.headers.get("cookie")?.match(/(?:^|;\s*)community_voter=([0-9a-f-]+)/i)?.[1];
  return value && z.string().uuid().safeParse(value).success ? value : null;
}

function hashVoterId(voterId) {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret || secret.length < 32) return null;
  return createHash("sha256").update(`${secret}:${voterId}`).digest("hex");
}

function json(body, status = 200, headers = {}) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers }
  });
}

function toReview(row) {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    category: row.category,
    quote: row.quote,
    likes: row.likes,
    createdAt: row.created_at,
    isSample: row.is_sample
  };
}

function fallbackReviewsResponse({ filterCategory, priorityCategory, preferredCategory }) {
  const filtered = filterCategory
    ? sampleReviews.filter((review) => review.category === filterCategory)
    : sampleReviews;
  const ranked = rankCommunityReviews(filtered, { priorityCategory, preferredCategory }).slice(0, 6);
  return json({
    reviews: ranked,
    likedIds: [],
    offline: true
  });
}

export async function GET(request) {
  const searchParams = new URL(request.url).searchParams;
  const requestedCategory = searchParams.get("priorityCategory");
  const requestedPreference = searchParams.get("preferredCategory");
  const priorityCategory = categories.includes(requestedCategory) ? requestedCategory : "";
  const preferredCategory = categories.includes(requestedPreference) ? requestedPreference : "";
  const requestedFilter = searchParams.get("category");
  const filterCategory = categories.includes(requestedFilter) ? requestedFilter : "";

  if (isSupabaseRecentlyUnreachable()) {
    return fallbackReviewsResponse({ filterCategory, priorityCategory, preferredCategory });
  }

  let client;
  try {
    client = getSupabaseAdmin();
    const voterId = voterIdFromRequest(request) || randomUUID();
    const voterHash = hashVoterId(voterId);
    let reviewsQuery = client.from("community_reviews")
      .select("id,name,city,category,quote,likes,is_sample,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (filterCategory) reviewsQuery = reviewsQuery.eq("category", filterCategory);
    const [reviewsResult, likesResult] = await Promise.all([
      reviewsQuery,
      voterHash
        ? client.from("community_review_likes")
          .select("review_id")
          .eq("voter_hash", voterHash)
          .order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null })
    ]);
    if (reviewsResult.error) {
      if (isNetworkFetchError(reviewsResult.error)) markSupabaseUnreachable();
      return fallbackReviewsResponse({ filterCategory, priorityCategory, preferredCategory });
    }
    if (likesResult.error) {
      if (isNetworkFetchError(likesResult.error)) markSupabaseUnreachable();
      return fallbackReviewsResponse({ filterCategory, priorityCategory, preferredCategory });
    }
    clearSupabaseUnreachable();

    const rankedReviews = rankCommunityReviews(
      (reviewsResult.data || []).map(toReview),
      { priorityCategory, preferredCategory }
    ).slice(0, 6);
    const reviewIds = rankedReviews.map((review) => review.id);
    const repliesResult = reviewIds.length
      ? await client.from("review_replies")
        .select("id,review_id,name,reply_text,created_at")
        .in("review_id", reviewIds)
        .order("created_at", { ascending: true })
      : { data: [], error: null };
    if (repliesResult.error && isNetworkFetchError(repliesResult.error)) {
      markSupabaseUnreachable();
    }

    const secure = new URL(request.url).protocol === "https:";
    const cookie = `${COOKIE_NAME}=${voterId}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
    return json({
      reviews: rankedReviews.map((review) => ({
        ...review,
        replies: (repliesResult.data || [])
          .filter((reply) => reply.review_id === review.id)
          .map((reply) => ({
            id: reply.id,
            reviewId: reply.review_id,
            name: reply.name,
            replyText: reply.reply_text,
            createdAt: reply.created_at
          }))
      })),
      likedIds: (likesResult.data || []).map((like) => like.review_id)
    }, 200, { "Set-Cookie": cookie });
  } catch (error) {
    if (isNetworkFetchError(error)) markSupabaseUnreachable();
    return fallbackReviewsResponse({ filterCategory, priorityCategory, preferredCategory });
  }
}

export async function POST(request) {
  if (!hasTrustedOrigin(request)) return json({ error: "Request origin could not be verified." }, 403);
  if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) {
    return json({ error: "Please submit your review using the website." }, 415);
  }

  let body;
  try {
    body = await readBoundedJson(request, 4096);
  } catch (error) {
    return json({ error: error.status === 413 ? "This review is too large." : "Please check your review and try again." }, error.status || 400);
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Enter your name, city, category, and a review of at least 5 characters." }, 400);

  let client;
  try {
    client = getSupabaseAdmin();
    const limit = await allowRateLimitedRequest(client, request);
    if (limit.missingIp) return json({ error: "We couldn’t verify this submission. Please try again later." }, 400);
    if (!limit.allowed) return json({ error: "Please wait a little before posting another review." }, 429);
  } catch (error) {
    console.warn("Community review submission is unavailable:", error.message);
    return json({ error: "Reviews are temporarily unavailable until Supabase is connected." }, 503);
  }

  const { data, error } = await client.from("community_reviews")
    .insert({ ...parsed.data, is_sample: false })
    .select("id,name,city,category,quote,likes,is_sample,created_at")
    .single();
  if (error) {
    console.warn("Community review could not be saved:", error.message);
    return json({ error: "We couldn’t save your review. Please try again." }, 500);
  }
  return json({ review: toReview(data) }, 201);
}
