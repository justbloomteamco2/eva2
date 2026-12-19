import { z } from "zod";
import { adminJson, verifyAdminRequest } from "../../../../lib/admin-auth";
import { readBoundedJson } from "../../../../lib/http";

export const runtime = "nodejs";

const leadTypes = ["enquiries", "creators", "ifi", "meetup", "feedback"];
const leadStatuses = ["new", "contacted", "qualified", "closed", "archived"];
const projectStatuses = ["received", "contacted", "selected", "closed"];

const statusUpdateSchema = z.object({
  type: z.enum(leadTypes),
  id: z.string().uuid(),
  status: z.string().trim().min(2).max(32)
}).strict();

export async function GET(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "enquiries";

  if (type === "summary") {
    const [enquiries, creators, ifi, meetup, feedback, events, reviews] = await Promise.all([
      auth.client.from("enquiries").select("id", { count: "exact", head: true }),
      auth.client.from("creator_registrations").select("id", { count: "exact", head: true }),
      auth.client.from("project_registrations").select("id", { count: "exact", head: true }).eq("project", "ifi"),
      auth.client.from("project_registrations").select("id", { count: "exact", head: true }).eq("project", "creators_meetup"),
      auth.client.from("feedback").select("id", { count: "exact", head: true }),
      auth.client.from("events").select("id", { count: "exact", head: true }).eq("status", "published"),
      auth.client.from("community_reviews").select("id", { count: "exact", head: true })
    ]);

    return adminJson({
      counts: {
        enquiries: enquiries.count || 0,
        creators: creators.count || 0,
        ifi: ifi.count || 0,
        meetup: meetup.count || 0,
        feedback: feedback.count || 0,
        publishedEvents: events.count || 0,
        reviews: reviews.count || 0
      }
    });
  }

  if (!leadTypes.includes(type)) {
    return adminJson({ error: "Invalid lead type." }, 400);
  }

  let query;
  if (type === "enquiries") {
    query = auth.client
      .from("enquiries")
      .select("id,name,email,organisation,category,message,status,created_at")
      .order("created_at", { ascending: false })
      .limit(150);
  } else if (type === "creators") {
    query = auth.client
      .from("creator_registrations")
      .select("id,name,phone,email,city,age,category,instagram,portfolio,audience_size,languages,skills,interests,photo_path,status,created_at")
      .order("created_at", { ascending: false })
      .limit(150);
  } else if (type === "ifi" || type === "meetup") {
    query = auth.client
      .from("project_registrations")
      .select("id,reference_number,project,full_name,date_of_birth,gender,phone,whatsapp,email,city,state,category,instagram,youtube,other_social_media,key_skills,about,portfolio,profile_photo_path,additional_photo_paths,preferred_collaborators,preferred_city,preferred_meetup_date,collaboration_interests,interested_in_future,heard_from,registration_status,payment_status,payment_amount_paise,created_at")
      .eq("project", type === "ifi" ? "ifi" : "creators_meetup")
      .order("created_at", { ascending: false })
      .limit(150);
  } else {
    query = auth.client
      .from("feedback")
      .select("id,feedback_type,name,attendee_email,attendee_phone,client_project,event,event_date,rating,would_attend_again,what_went_well,what_to_improve,message,media_paths,status,created_at")
      .order("created_at", { ascending: false })
      .limit(150);
  }

  const { data, error } = await query;
  if (error) {
    console.error(`Admin leads fetch failed (${type}):`, error.message);
    return adminJson({ error: "Leads could not be loaded." }, 500);
  }

  return adminJson({ type, items: data || [] });
}

export async function PATCH(request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;

  let body;
  try {
    body = await readBoundedJson(request, 2048);
  } catch (error) {
    return adminJson({ error: error.message || "Invalid request body." }, error.status || 400);
  }

  const parsed = statusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return adminJson({ error: "Invalid status update payload." }, 400);
  }

  const { type, id, status } = parsed.data;
  const isProject = type === "ifi" || type === "meetup";
  const allowed = isProject ? projectStatuses : leadStatuses;
  if (!allowed.includes(status)) {
    return adminJson({ error: "Selected status is not allowed." }, 400);
  }

  const table = type === "enquiries"
    ? "enquiries"
    : type === "creators"
      ? "creator_registrations"
      : isProject
        ? "project_registrations"
        : "feedback";

  const updatePayload = isProject
    ? { registration_status: status }
    : { status, updated_at: new Date().toISOString() };

  const { data, error } = await auth.client
    .from(table)
    .update(updatePayload)
    .eq("id", id)
    .select("id")
    .single();

  if (error) {
    console.error(`Admin lead status update failed (${type}):`, error.message);
    return adminJson({ error: "Status could not be updated." }, 500);
  }

  return adminJson({ id: data.id, status });
}
