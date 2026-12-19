import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../../lib/admin-auth";
import { isSafeStoragePath } from "../../../../../lib/admin-utils";
import { readBoundedJson } from "../../../../../lib/http";

export const runtime = "nodejs";

const ALLOWED_BUCKETS = new Set([
  "creator-photos",
  "project-registration-photos",
  "feedback-attachments"
]);

const photoRequestSchema = z.object({
  bucket: z.string().trim().min(1).max(80),
  path: z.string().trim().min(1).max(512)
}).strict();

export async function POST(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  let body;
  try {
    body = await readBoundedJson(request, 2048);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = photoRequestSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: "Invalid photo request." }, 400);
  }

  const { bucket, path } = parsed.data;
  if (!ALLOWED_BUCKETS.has(bucket) || !isSafeStoragePath(path)) {
    return adminJson({ error: "Requested photo path is not allowed." }, 400);
  }

  const { data, error } = await auth.client.storage
    .from(bucket)
    .createSignedUrl(path, 900);

  if (error || !data?.signedUrl) {
    console.error(`Admin signed photo URL failed (${bucket}):`, error?.message);
    return adminJson({ error: "Photo preview could not be loaded." }, 404);
  }

  return adminJson({ signedUrl: data.signedUrl, expiresIn: 900 });
}
