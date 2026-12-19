import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../../lib/admin-auth";
import { readBoundedJson } from "../../../../../lib/http";

export const runtime = "nodejs";

const replySchema = z.object({
  name: z.string().trim().min(2).max(80).default("Bardapure Productions®"),
  replyText: z.string().trim().min(2).max(500)
}).strict();

export async function POST(request, { params }) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return adminJson({ error: "Review ID is invalid." }, 400);
  }

  let body;
  try {
    body = await readBoundedJson(request, 4096);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: "Enter a reply between 2 and 500 characters." }, 400);
  }

  const { data, error } = await auth.client
    .from("review_replies")
    .insert({
      review_id: id,
      name: parsed.data.name,
      reply_text: parsed.data.replyText
    })
    .select("id,review_id,name,reply_text,created_at")
    .single();

  if (error) {
    console.error("Admin review reply failed:", error.message);
    return adminJson({ error: "Reply could not be saved." }, 500);
  }

  return adminJson({ reply: data }, 201);
}

export async function DELETE(request, { params }) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return adminJson({ error: "Review ID is invalid." }, 400);
  }

  const { error } = await auth.client.from("community_reviews").delete().eq("id", id);
  if (error) {
    console.error("Admin review delete failed:", error.message);
    return adminJson({ error: "Review could not be deleted. Ensure DELETE permission is granted to service_role." }, 500);
  }

  return adminJson({ deleted: true });
}
