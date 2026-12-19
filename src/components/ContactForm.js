"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, Sparkles } from "lucide-react";
import { useToast } from "./ToastProvider";
import { readApiResponse } from "../lib/client-api";

const initialState = { name: "", email: "", organisation: "", message: "", category: "Brand partnership", website: "" };

const quickCategories = [
  "Brand partnership",
  "Event production",
  "Creator campaign",
  "Campus partnership"
];

const budgetOptions = [
  "Under ₹50,000",
  "₹50,000 – ₹1.5L",
  "₹1.5L – ₹5L",
  "₹5L+",
  "Not sure yet"
];

const timelineOptions = [
  "Within 2 weeks",
  "This month",
  "1–3 months",
  "Flexible / planning ahead"
];

const deliverableOptions = [
  "On-ground activation",
  "Campus event",
  "Creator / influencer team",
  "Reels & video recap",
  "Photography",
  "Branding & collateral"
];

export default function ContactForm({ category = "Brand partnership", service = "" }) {
  const notify = useToast();
  const [values, setValues] = useState({
    ...initialState,
    category,
    message: service ? `We’d love to enquire about ${service}. ` : ""
  });
  const [showBriefBuilder, setShowBriefBuilder] = useState(false);
  const [brief, setBrief] = useState({
    city: "",
    budget: "",
    timeline: "",
    deliverables: []
  });
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setValues((previous) => ({ ...previous, category }));
  }, [category]);

  function update(event) {
    setValues((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  }

  function toggleDeliverable(item) {
    setBrief((previous) => ({
      ...previous,
      deliverables: previous.deliverables.includes(item)
        ? previous.deliverables.filter((entry) => entry !== item)
        : [...previous.deliverables, item]
    }));
  }

  function applyBriefToMessage() {
    const lines = [
      `Project type: ${values.category}`,
      service ? `Service: ${service}` : "",
      brief.city ? `City: ${brief.city}` : "",
      brief.timeline ? `Timeline: ${brief.timeline}` : "",
      brief.budget ? `Estimated budget: ${brief.budget}` : "",
      brief.deliverables.length ? `Deliverables: ${brief.deliverables.join(", ")}` : ""
    ].filter(Boolean);

    if (!lines.length) return;
    const summary = `${lines.join("\n")}\n\nGoal / extra notes: `;
    setValues((previous) => ({ ...previous, message: summary }));
    setShowBriefBuilder(false);
    notify("Brief added to your message. Add any final notes and send!");
  }

  async function submit(event) {
    event.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");
      setStatus("success");
      setMessage(result.notificationPending
        ? "Your enquiry was received. Its email notification is queued for retry."
        : "Thank you. We’ll be in touch soon.");
      setValues({ ...initialState, category });
      setBrief({ city: "", budget: "", timeline: "", deliverables: [] });
      notify(result.notificationPending
        ? "Your enquiry was received; its email notification is queued for retry."
        : "Your enquiry was sent. We’ll be in touch soon.");
    } catch (error) {
      const errorMessage = error.message || "We couldn’t send that just now. Please try again.";
      setStatus("error");
      setMessage(errorMessage);
      notify(errorMessage, "error");
    }
  }

  return (
    <form className="contact-form" onSubmit={submit} aria-describedby="form-status">
      <div className="contact-form__top">
        <p className="contact-form__note">A few details to get the conversation started. We usually reply within two working days.</p>
        <button
          type="button"
          className={`brief-toggle${showBriefBuilder ? " is-active" : ""}`}
          aria-expanded={showBriefBuilder}
          onClick={() => setShowBriefBuilder((current) => !current)}
        >
          <Sparkles size={13} aria-hidden="true" />
          {showBriefBuilder ? "Hide brief builder" : "Guided brief builder"}
        </button>
      </div>

      <div className="contact-quick-picks" role="group" aria-label="Quick enquiry type">
        {quickCategories.map((item) => (
          <button
            key={item}
            type="button"
            className={values.category === item ? "is-active" : undefined}
            aria-pressed={values.category === item}
            onClick={() => setValues((previous) => ({ ...previous, category: item }))}
          >
            {item}
          </button>
        ))}
      </div>

      {showBriefBuilder && (
        <section className="brief-builder" aria-label="Guided campaign brief builder">
          <div className="brief-builder__grid">
            <label>
              Target city
              <input
                type="text"
                placeholder="e.g. Bengaluru, Hyderabad, Bidar"
                value={brief.city}
                onChange={(e) => setBrief((prev) => ({ ...prev, city: e.target.value }))}
              />
            </label>
            <label>
              Estimated budget
              <select
                value={brief.budget}
                onChange={(e) => setBrief((prev) => ({ ...prev, budget: e.target.value }))}
              >
                <option value="">Choose range</option>
                {budgetOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Target timeline
              <select
                value={brief.timeline}
                onChange={(e) => setBrief((prev) => ({ ...prev, timeline: e.target.value }))}
              >
                <option value="">Choose timeline</option>
                {timelineOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <fieldset className="brief-deliverables">
            <legend>Deliverables needed</legend>
            <div>
              {deliverableOptions.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={brief.deliverables.includes(item)}
                  className={brief.deliverables.includes(item) ? "is-active" : undefined}
                  onClick={() => toggleDeliverable(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </fieldset>
          <button type="button" className="brief-apply-btn" onClick={applyBriefToMessage}>
            Insert brief into message <ArrowUpRight size={14} aria-hidden="true" />
          </button>
        </section>
      )}

      <div className="form-row">
        <label>Your name <span className="form-field__meta">Required</span><input required name="name" autoComplete="name" minLength={2} maxLength={100} placeholder="How should we address you?" value={values.name} onChange={update} /></label>
        <label>Email address <span className="form-field__meta">Required</span><input required type="email" name="email" autoComplete="email" maxLength={254} placeholder="you@company.com" value={values.email} onChange={update} /></label>
      </div>
      <div className="form-row">
        <label>Brand / organisation <span className="form-field__meta">Optional</span><input name="organisation" autoComplete="organization" maxLength={160} placeholder="Company, college or team" value={values.organisation} onChange={update} /></label>
        <label>I’m interested in <span className="form-field__meta">Required</span>
          <select required name="category" value={values.category} onChange={update}>
            <option>Brand partnership</option>
            <option>Event production</option>
            <option>Creator campaign</option>
            <option>Campus partnership</option>
            <option>Film / production enquiry</option>
            <option>Joining the network</option>
            <option>Something else</option>
          </select>
        </label>
      </div>
      <label>
        Tell us a little about it <span className="form-field__meta">Required · {values.message.length}/4000</span>
        <textarea required name="message" rows={5} minLength={10} maxLength={4000} placeholder="Share your city, tentative dates, or campaign goals." value={values.message} onChange={update} />
      </label>
      <label className="honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={update} /></label>
      <div className="form-submit">
        <button className="button-link button-link--light" disabled={status === "sending"} type="submit">
          <span>{status === "sending" ? "Sending…" : "Send your enquiry"}</span><ArrowUpRight aria-hidden="true" size={17} />
        </button>
        <p id="form-status" role="status" className={`form-status form-status--${status}`}>
          {status === "success" && <CheckCircle2 size={14} aria-hidden="true" />} {message}
        </p>
      </div>
    </form>
  );
}
