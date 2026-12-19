import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../../../../lib/admin-auth";

export const runtime = "nodejs";

export async function DELETE(request, { params }) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { id, replyId } = await params;
  if (!z.string().uuid().safeParse(id).success || !z.string().uuid().safeParse(replyId).success) {
    return adminJson({ error: "Invalid review or reply ID." }, 400);
  }

  const { data, error } = await auth.client
    .from("review_replies")
    .delete()
    .eq("id", replyId)
    .eq("review_id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Admin review reply delete failed:", error.message);
    return adminJson({ error: "Reply could not be deleted. Ensure DELETE permission is granted to service_role." }, 500);
  }

  if (!data) {
    return adminJson({ error: "Reply not found." }, 404);
  }

  return adminJson({ deleted: true, id: data.id });
}
