"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, Eye, Pencil, Upload, X } from "lucide-react";
import { creatorCategories, creatorInterests } from "../data/content";
import { MAX_CREATOR_PHOTO_BYTES } from "../lib/upload-limits";
import { useToast } from "./ToastProvider";
import { readApiResponse } from "../lib/client-api";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  city: "",
  age: "",
  category: "",
  instagram: "",
  portfolio: "",
  audienceSize: "",
  languages: "",
  skills: "",
  interests: [],
  website: ""
};

export default function CreatorRegistrationForm({ initialCategory = "", onCategoryChange }) {
  const notify = useToast();
  const [values, setValues] = useState({ ...emptyForm, category: initialCategory });
  const [photo, setPhoto] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [previewMode, setPreviewMode] = useState(false);
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setValues((previous) => previous.category === initialCategory
      ? previous
      : { ...previous, category: initialCategory });
  }, [initialCategory]);

  useEffect(() => {
    if (!photo) {
      setPhotoPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function selectPhoto(event) {
    const selected = event.target.files?.[0] || null;
    setMessage("");
    if (selected && selected.size > MAX_CREATOR_PHOTO_BYTES) {
      event.target.value = "";
      setPhoto(null);
      setStatus("error");
      setMessage("Choose a profile photo smaller than 5 MB.");
      notify("Choose a profile photo smaller than 5 MB.", "error");
      return;
    }
    setStatus("idle");
    setPhoto(selected);
  }

  function update(event) {
    const { name, value, checked } = event.target;
    if (name === "category") onCategoryChange?.(value);
    setValues((previous) => {
      if (name === "interests") {
        const interests = checked
          ? [...previous.interests, value]
          : previous.interests.filter((interest) => interest !== value);
        return { ...previous, interests };
      }
      return { ...previous, [name]: value };
    });
  }

  async function submit(event) {
    event.preventDefault();
    if (status === "sending") return;
    const formElement = event.currentTarget;
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => {
      if (key !== "interests") formData.append(key, value);
    });
    values.interests.forEach((interest) => formData.append("interests", interest));
    if (photo) formData.append("photo", photo);

    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch("/api/creators", { method: "POST", body: formData });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "We couldn’t send your application.");
      setValues(emptyForm);
      onCategoryChange?.("");
      setPhoto(null);
      setPreviewMode(false);
      formElement.reset();
      setStatus("success");
      setMessage(result.notificationPending
        ? "Your application is saved. Its notification email is queued for retry."
        : "Welcome to the Bardapure Productions® Network! Your profile is in. We’ll reach out when relevant opportunities come up.");
      notify(result.notificationPending
        ? "Application saved. Email delivery is queued for retry."
        : "Your creator application was submitted.");
    } catch (error) {
      setStatus("error");
      const errorMessage = error.message || "We couldn’t send your application. Please try again.";
      setMessage(errorMessage);
      notify(errorMessage, "error");
    }
  }

  const hasPreviewDetails = Boolean(
    values.name || values.city || values.category || values.skills || photoPreviewUrl
  );

  return (
    <form className="creator-form" onSubmit={submit} aria-describedby="creator-form-status">
      <div className="creator-form__intro">
        <div>
          <h3>Job / creator <em>application.</em></h3>
          <p>Share your profile once. Preview how it looks before sending—we’ll keep it on file for relevant campaigns.</p>
        </div>
        <div className="creator-form__mode-toggle" role="group" aria-label="Form view mode">
          <button
            type="button"
            className={!previewMode ? "is-active" : undefined}
            aria-pressed={!previewMode}
            onClick={() => setPreviewMode(false)}
          >
            <Pencil size={13} aria-hidden="true" /> Edit form
          </button>
          <button
            type="button"
            className={previewMode ? "is-active" : undefined}
            aria-pressed={previewMode}
            onClick={() => setPreviewMode(true)}
          >
            <Eye size={13} aria-hidden="true" /> Preview profile
          </button>
        </div>
      </div>

      {previewMode && (
        <section className="creator-preview-card" aria-label="Creator profile preview">
          <div className="creator-preview-card__photo">
            {photoPreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoPreviewUrl} alt="Uploaded profile preview" />
            ) : (
              <span>{values.name ? values.name.trim().charAt(0).toUpperCase() : "B"}</span>
            )}
          </div>
          <div className="creator-preview-card__body">
            <span className="eyebrow">{values.category || "Category not selected"}</span>
            <h4>{values.name || "Your name"}</h4>
            <p className="creator-preview-card__meta">
              {[values.city, values.age ? `${values.age} yrs` : "", values.audienceSize].filter(Boolean).join(" · ") || "Add your city, age, and audience size"}
            </p>
            {values.skills && <p><strong>Skills:</strong> {values.skills}</p>}
            {values.languages && <p><strong>Languages:</strong> {values.languages}</p>}
            <p className="creator-preview-card__links">
              {values.instagram && <span>Instagram: {values.instagram}</span>}
              {values.portfolio && <span>Portfolio: {values.portfolio}</span>}
            </p>
            {values.interests.length > 0 && (
              <div className="creator-preview-card__tags">
                {values.interests.map((interest) => <span key={interest}>{interest}</span>)}
              </div>
            )}
            <p className="creator-preview-card__note">
              {hasPreviewDetails
                ? "Looks good? Click Submit & join below, or switch back to Edit form to adjust anything."
                : "Fill in your details in Edit form to see your live profile card here."}
            </p>
          </div>
        </section>
      )}

      <div className="creator-form__grid" hidden={previewMode}>
        <div className="creator-form__section-heading"><span>01 / The essentials</span><small>Required to create your profile</small></div>
        <label>Full name <span className="form-field__meta">Required</span><input required name="name" autoComplete="name" minLength={2} maxLength={100} value={values.name} onChange={update} /></label>
        <label>Phone number <span className="form-field__meta">Required</span><input required name="phone" type="tel" autoComplete="tel" inputMode="tel" pattern="[0-9+\(\) .\-]{8,20}" maxLength={20} placeholder="+91 12345 67890" value={values.phone} onChange={update} /></label>
        <label>Email address <span className="form-field__meta">Required</span><input required name="email" type="email" autoComplete="email" maxLength={254} value={values.email} onChange={update} /></label>
        <label>City <span className="form-field__meta">Required</span><input required name="city" autoComplete="address-level2" minLength={2} maxLength={100} placeholder="Where are you based?" value={values.city} onChange={update} /></label>
        <label>Age <span className="form-field__meta">18+ · Required</span><input required name="age" type="number" min={18} max={100} inputMode="numeric" value={values.age} onChange={update} /></label>
        <label>Profession / category <span className="form-field__meta">Required</span><select required name="category" value={values.category} onChange={update}><option value="">Choose your category</option>{creatorCategories.map((category) => <option key={category}>{category}</option>)}</select></label>
        <div className="creator-form__section-heading"><span>02 / Your craft</span><small>Help us match you with the right opportunity</small></div>
        <label>Instagram handle <span className="form-field__meta">Optional</span><input name="instagram" placeholder="@yourhandle" maxLength={80} value={values.instagram} onChange={update} /></label>
        <label>YouTube / portfolio link <span className="form-field__meta">Optional</span><input name="portfolio" type="url" placeholder="https://" maxLength={500} value={values.portfolio} onChange={update} /></label>
        <label>Audience size <span className="form-field__meta">Optional</span><input name="audienceSize" placeholder="e.g. 12k or just getting started" maxLength={80} value={values.audienceSize} onChange={update} /></label>
        <label>Languages <span className="form-field__meta">Required</span><input required name="languages" placeholder="e.g. Kannada, English, Hindi" maxLength={200} value={values.languages} onChange={update} /></label>
        <label className="creator-form__wide">
          Skills <span className="form-field__meta">Required · {values.skills.length}/500</span>
          <input required name="skills" placeholder="What do you love to create?" maxLength={500} value={values.skills} onChange={update} />
        </label>
        <label className="creator-form__upload creator-form__wide">
          <span>Profile photo <span className="form-field__meta">Required · JPG, PNG or WebP · Up to 5 MB</span></span>
          <span className="creator-form__upload-control">
            <Upload size={17} />
            <span>{photo ? `${photo.name} · ${(photo.size / (1024 * 1024)).toFixed(1)} MB` : "Choose a clear photo of yourself"}</span>
          </span>
          <input required name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Profile photo" onChange={selectPhoto} />
        </label>
        {photoPreviewUrl && (
          <div className="creator-upload-thumb creator-form__wide">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoPreviewUrl} alt="Selected profile photo preview" />
            <div>
              <strong>Ready to upload</strong>
              <span>{photo?.name}</span>
            </div>
            <button type="button" onClick={() => setPhoto(null)} aria-label="Remove selected photo">
              <X size={15} />
            </button>
          </div>
        )}
      </div>

      <fieldset className="creator-interests" hidden={previewMode}>
        <legend>I’m interested in <span>Optional · Select all that apply</span></legend>
        <div className="creator-interests__options">
          {creatorInterests.map((interest) => (
            <label key={interest}>
              <input type="checkbox" name="interests" value={interest} checked={values.interests.includes(interest)} onChange={update} />
              <span>{interest}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={update} /></label>

      <div className="creator-form__submit">
        <button className="button-link button-link--dark" disabled={status === "sending"} type="submit">
          <span>{status === "sending" ? "Sending…" : "Submit & join"}</span>
          <ArrowUpRight size={17} />
        </button>
        {!previewMode && hasPreviewDetails && (
          <button className="creator-preview-trigger" type="button" onClick={() => setPreviewMode(true)}>
            <Eye size={14} aria-hidden="true" /> Preview before sending
          </button>
        )}
        <p id="creator-form-status" className={`creator-form__status creator-form__status--${status}`} role="status">
          {status === "success" && <CheckCircle2 size={14} aria-hidden="true" />} {message}
        </p>
      </div>
      <p className="creator-form__privacy">Your details and profile photo are stored privately. They’re only for Bardapure’s team to consider creator opportunities.</p>
    </form>
  );
}
