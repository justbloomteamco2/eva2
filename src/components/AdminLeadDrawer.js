"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Image as ImageIcon, Loader2, X } from "lucide-react";
import { isSafeHttpUrl } from "../lib/admin-utils";

function collectPhotoRefs(type, lead) {
  if (!lead) return [];
  const refs = [];
  if (type === "creators" && lead.photo_path) {
    refs.push({ label: "Profile photo", bucket: "creator-photos", path: lead.photo_path });
  }
  if ((type === "ifi" || type === "meetup")) {
    if (lead.profile_photo_path) {
      refs.push({ label: "Profile photo", bucket: "project-registration-photos", path: lead.profile_photo_path });
    }
    if (Array.isArray(lead.additional_photo_paths)) {
      lead.additional_photo_paths.forEach((p, idx) => {
        if (p) refs.push({ label: `Portfolio photo ${idx + 1}`, bucket: "project-registration-photos", path: p });
      });
    }
  }
  if (type === "feedback" && Array.isArray(lead.media_paths)) {
    lead.media_paths.forEach((p, idx) => {
      if (p) refs.push({ label: `Attachment ${idx + 1}`, bucket: "feedback-attachments", path: p });
    });
  }
  return refs;
}

function buildDetailFields(type, lead) {
  if (!lead) return [];
  const push = (list, label, value, isLink = false) => {
    if (value === null || value === undefined || value === "") return;
    if (Array.isArray(value) && value.length === 0) return;
    list.push({
      label,
      value: Array.isArray(value) ? value.join(", ") : String(value),
      isLink
    });
  };
  const fields = [];
  push(fields, "Reference", lead.reference_number);
  push(fields, "Email", lead.email || lead.attendee_email);
  push(fields, "Phone", lead.phone || lead.attendee_phone);
  push(fields, "WhatsApp", lead.whatsapp);
  push(fields, "Organisation", lead.organisation);
  push(fields, "City / State", [lead.city, lead.state].filter(Boolean).join(", "));
  push(fields, "Age", lead.age);
  push(fields, "Date of birth", lead.date_of_birth);
  push(fields, "Gender", lead.gender);
  push(fields, "Category", lead.category || lead.feedback_type);
  push(fields, "Audience size", lead.audience_size);
  push(fields, "Instagram", lead.instagram, isSafeHttpUrl(lead.instagram));
  push(fields, "YouTube", lead.youtube, isSafeHttpUrl(lead.youtube));
  push(fields, "Other socials", lead.other_social_media);
  push(fields, "Portfolio", lead.portfolio, isSafeHttpUrl(lead.portfolio));
  push(fields, "Languages", lead.languages);
  push(fields, "Skills", lead.skills || lead.key_skills);
  push(fields, "Interests", lead.interests || lead.collaboration_interests);
  push(fields, "Preferred city", lead.preferred_city);
  push(fields, "Preferred meet-up date", lead.preferred_meetup_date);
  push(fields, "Preferred collaborators", lead.preferred_collaborators);
  push(fields, "Future projects", lead.interested_in_future);
  push(fields, "Heard from", lead.heard_from);
  push(fields, "Payment status", lead.payment_status);
  if (typeof lead.payment_amount_paise === "number" && lead.payment_amount_paise > 0) {
    push(fields, "Amount", `₹${(lead.payment_amount_paise / 100).toLocaleString("en-IN")}`);
  }
  push(fields, "Client / Project", lead.client_project);
  push(fields, "Event", lead.event);
  push(fields, "Event date", lead.event_date);
  push(fields, "Rating", lead.rating ? `${lead.rating}/5 ★` : "");
  push(fields, "Would attend again", lead.would_attend_again);
  push(fields, "What went well", lead.what_went_well);
  push(fields, "What to improve", lead.what_to_improve);
  push(fields, "About / Message", lead.about || lead.message);
  return fields;
}

export default function AdminLeadDrawer({
  lead,
  leadType,
  statusOptions,
  currentStatus,
  authedFetch,
  onStatusChange,
  onClose
}) {
  const [signedPhotos, setSignedPhotos] = useState({});
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState("");

  const photoRefs = collectPhotoRefs(leadType, lead);

  useEffect(() => {
    setSignedPhotos({});
    setPhotoError("");
    setLoadingPhotos(false);
  }, [lead?.id, leadType]);

  useEffect(() => {
    if (!lead) return;
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lead, onClose]);

  if (!lead) return null;

  const displayName = lead.name || lead.full_name || "Anonymous";
  const fields = buildDetailFields(leadType, lead);

  async function loadPreviews() {
    if (loadingPhotos || photoRefs.length === 0) return;
    setLoadingPhotos(true);
    setPhotoError("");
    const nextMap = {};
    try {
      await Promise.all(photoRefs.map(async (ref) => {
        const result = await authedFetch("/api/admin/leads/photo", {
          method: "POST",
          body: JSON.stringify({ bucket: ref.bucket, path: ref.path })
        });
        if (result?.signedUrl) nextMap[ref.path] = result.signedUrl;
      }));
      setSignedPhotos(nextMap);
    } catch (error) {
      setPhotoError(error.message || "Could not load photo previews.");
    } finally {
      setLoadingPhotos(false);
    }
  }

  return (
    <div className="admin-drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="admin-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Details for ${displayName}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-drawer__head">
          <div>
            <span className="eyebrow">{leadType.toUpperCase()} SUBMISSION</span>
            <h2>{displayName}</h2>
          </div>
          <button type="button" className="admin-drawer__close" onClick={onClose} aria-label="Close detail drawer">
            <X size={18} />
          </button>
        </div>

        <div className="admin-drawer__status">
          <label>
            Status
            <select
              value={currentStatus || statusOptions[0]}
              onChange={(event) => onStatusChange(lead.id, event.target.value)}
            >
              {statusOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>

        {photoRefs.length > 0 && (
          <section className="admin-drawer__photos" aria-label="Uploaded photos">
            <div className="admin-drawer__photos-head">
              <strong><ImageIcon size={14} aria-hidden="true" /> Attached media ({photoRefs.length})</strong>
              <button type="button" onClick={loadPreviews} disabled={loadingPhotos}>
                {loadingPhotos ? <><Loader2 size={13} className="spin" aria-hidden="true" /> Loading…</> : "Load signed previews"}
              </button>
            </div>
            {photoError && <p className="admin-error">{photoError}</p>}
            <div className="admin-drawer__photo-grid">
              {photoRefs.map((ref) => {
                const url = signedPhotos[ref.path];
                return (
                  <figure key={ref.path}>
                    {url ? (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={ref.label} />
                      </a>
                    ) : (
                      <div className="admin-drawer__photo-placeholder">Private</div>
                    )}
                    <figcaption>{ref.label}</figcaption>
                  </figure>
                );
              })}
            </div>
          </section>
        )}

        <dl className="admin-drawer__fields">
          {fields.map((field) => (
            <div key={field.label}>
              <dt>{field.label}</dt>
              <dd>
                {field.isLink ? (
                  <a href={field.value} target="_blank" rel="noopener noreferrer">
                    {field.value} <ExternalLink size={12} aria-hidden="true" />
                  </a>
                ) : (
                  field.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}
