import { adminJson, verifyAdminRequest } from "../../../../lib/admin-auth";

export const runtime = "nodejs";

export async function GET(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const [reviewsRes, repliesRes] = await Promise.all([
    auth.client
      .from("community_reviews")
      .select("id,name,city,category,quote,likes,is_sample,created_at")
      .order("created_at", { ascending: false })
      .limit(150),
    auth.client
      .from("review_replies")
      .select("id,review_id,name,reply_text,created_at")
      .order("created_at", { ascending: true })
      .limit(500)
  ]);

  if (reviewsRes.error || repliesRes.error) {
    console.error("Admin reviews fetch failed:", reviewsRes.error?.message || repliesRes.error?.message);
    return adminJson({ error: "Community reviews could not be loaded." }, 500);
  }

  const repliesByReview = new Map();
  for (const reply of repliesRes.data || []) {
    const existing = repliesByReview.get(reply.review_id) || [];
    existing.push(reply);
    repliesByReview.set(reply.review_id, existing);
  }

  const reviews = (reviewsRes.data || []).map((review) => ({
    ...review,
    replies: repliesByReview.get(review.id) || []
  }));

  return adminJson({ reviews });
}
