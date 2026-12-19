"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Download,
  Eye,
  Inbox,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
  Users
} from "lucide-react";
import { buildCsvDocument, getLeadCsvColumns } from "../lib/admin-utils";
import { readApiResponse } from "../lib/client-api";
import AdminLeadDrawer from "./AdminLeadDrawer";
import AdminPortfolioPanel from "./AdminPortfolioPanel";
import { useToast } from "./ToastProvider";

const emptyEvent = {
  title: "",
  date: "",
  city: "",
  poster_url: "",
  description: "",
  registration_type: "free",
  registration_link: "",
  status: "draft"
};

const emptySettings = {
  email: "",
  whatsapp: "",
  city: "",
  address: "",
  instagram: "",
  founderInstagram: ""
};

const leadTabs = [
  ["enquiries", "Enquiries"],
  ["creators", "Creators"],
  ["ifi", "IFI"],
  ["meetup", "Meet-Up"],
  ["feedback", "Feedback"]
];

const standardStatuses = ["new", "contacted", "qualified", "closed", "archived"];
const projectStatuses = ["received", "contacted", "selected", "closed"];

function formatDate(value) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminWorkspace({ supabaseConfigured }) {
  const notify = useToast();
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("events");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [summary, setSummary] = useState(null);
  const [events, setEvents] = useState([]);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [editingEventId, setEditingEventId] = useState("");
  const [eventBusy, setEventBusy] = useState(false);

  const [leadType, setLeadType] = useState("enquiries");
  const [leads, setLeads] = useState([]);
  const [leadSearch, setLeadSearch] = useState("");
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  const [portfolioItems, setPortfolioItems] = useState([]);

  const [reviews, setReviews] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const [settings, setSettings] = useState(emptySettings);
  const [settingsBusy, setSettingsBusy] = useState(false);

  const authedFetch = useCallback(async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      cache: "no-store",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`
      }
    });
    const result = await readApiResponse(response);
    if (response.status === 401) {
      setToken("");
      setUser(null);
      throw new Error(result.error || "Session expired. Please sign in again.");
    }
    if (!response.ok) {
      throw new Error(result.error || "Request failed.");
    }
    return result;
  }, [token]);

  const loadSummary = useCallback(async () => {
    const result = await authedFetch("/api/admin/leads?type=summary");
    setSummary(result.counts);
  }, [authedFetch]);

  const loadEvents = useCallback(async () => {
    const result = await authedFetch("/api/admin/events");
    setEvents(result.events || []);
  }, [authedFetch]);

  const loadLeads = useCallback(async (type) => {
    setLeadsLoading(true);
    try {
      const result = await authedFetch(`/api/admin/leads?type=${type}`);
      setLeads(result.items || []);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setLeadsLoading(false);
    }
  }, [authedFetch, notify]);

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true);
    try {
      const result = await authedFetch("/api/admin/reviews");
      setReviews(result.reviews || []);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setReviewsLoading(false);
    }
  }, [authedFetch, notify]);

  const loadPortfolio = useCallback(async () => {
    try {
      const result = await authedFetch("/api/admin/portfolio");
      setPortfolioItems(result.items || []);
    } catch (error) {
      notify(error.message, "error");
    }
  }, [authedFetch, notify]);

  const loadSettings = useCallback(async () => {
    try {
      const result = await authedFetch("/api/admin/settings");
      setSettings({ ...emptySettings, ...result.settings });
    } catch (error) {
      notify(error.message, "error");
    }
  }, [authedFetch, notify]);

  useEffect(() => {
    if (!token) return;
    loadSummary().catch(() => {});
    loadEvents().catch((error) => notify(error.message, "error"));
    loadSettings().catch(() => {});
  }, [token, loadSummary, loadEvents, loadSettings, notify]);

  useEffect(() => {
    if (!token) return;
    if (activeTab === "leads") loadLeads(leadType);
    if (activeTab === "portfolio") loadPortfolio();
    if (activeTab === "reviews") loadReviews();
    if (activeTab === "settings") loadSettings();
  }, [token, activeTab, leadType, loadLeads, loadPortfolio, loadReviews, loadSettings]);

  async function handleLogin(event) {
    event.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true);
    setLoginError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "Sign in failed.");
      setToken(result.accessToken);
      setUser(result.user);
      setLoginPassword("");
      notify("Signed in to Bardapure Admin.");
    } catch (error) {
      setLoginError(error.message || "Sign in failed.");
    } finally {
      setLoginBusy(false);
    }
  }

  function signOut() {
    setToken("");
    setUser(null);
    setSummary(null);
    setEvents([]);
    setLeads([]);
    setSelectedLead(null);
    setPortfolioItems([]);
    setReviews([]);
    notify("Signed out.");
  }

  async function saveEvent(event) {
    event.preventDefault();
    if (eventBusy) return;
    setEventBusy(true);
    try {
      const endpoint = editingEventId ? `/api/admin/events/${editingEventId}` : "/api/admin/events";
      const method = editingEventId ? "PATCH" : "POST";
      await authedFetch(endpoint, { method, body: JSON.stringify(eventForm) });
      setEventForm(emptyEvent);
      setEditingEventId("");
      await Promise.all([loadEvents(), loadSummary()]);
      notify(editingEventId ? "Event updated." : "Event created.");
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setEventBusy(false);
    }
  }

  async function toggleEventStatus(item) {
    try {
      const nextStatus = item.status === "published" ? "draft" : "published";
      await authedFetch(`/api/admin/events/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus })
      });
      await Promise.all([loadEvents(), loadSummary()]);
      notify(nextStatus === "published" ? "Event published." : "Event moved to draft.");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function deleteEvent(id) {
    try {
      await authedFetch(`/api/admin/events/${id}`, { method: "DELETE" });
      await Promise.all([loadEvents(), loadSummary()]);
      notify("Event deleted.");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function updateLeadStatus(id, status) {
    try {
      await authedFetch("/api/admin/leads", {
        method: "PATCH",
        body: JSON.stringify({ type: leadType, id, status })
      });
      const isProject = leadType === "ifi" || leadType === "meetup";
      const patch = isProject ? { registration_status: status } : { status };
      setLeads((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
      setSelectedLead((current) => (current?.id === id ? { ...current, ...patch } : current));
      notify("Status updated.");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  function exportLeadsCsv() {
    if (!filteredLeads.length) {
      notify("No rows to export.", "error");
      return;
    }
    const columns = getLeadCsvColumns(leadType);
    const csv = buildCsvDocument(columns, filteredLeads);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `bardapure-${leadType}-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredLeads.length} rows to CSV.`);
  }

  async function postReviewReply(event, reviewId) {
    event.preventDefault();
    const text = (replyDrafts[reviewId] || "").trim();
    if (text.length < 2) return;
    try {
      const result = await authedFetch(`/api/admin/reviews/${reviewId}`, {
        method: "POST",
        body: JSON.stringify({ name: "Bardapure Productions®", replyText: text })
      });
      setReviews((current) => current.map((review) => review.id === reviewId
        ? { ...review, replies: [...(review.replies || []), result.reply] }
        : review));
      setReplyDrafts((current) => ({ ...current, [reviewId]: "" }));
      notify("Official reply posted.");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function deleteReviewReply(reviewId, replyId) {
    try {
      await authedFetch(`/api/admin/reviews/${reviewId}/replies/${replyId}`, { method: "DELETE" });
      setReviews((current) => current.map((review) => review.id === reviewId
        ? { ...review, replies: (review.replies || []).filter((reply) => reply.id !== replyId) }
        : review));
      notify("Reply deleted.");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function deleteReview(reviewId) {
    try {
      await authedFetch(`/api/admin/reviews/${reviewId}`, { method: "DELETE" });
      setReviews((current) => current.filter((review) => review.id !== reviewId));
      await loadSummary();
      notify("Review deleted.");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function saveSettings(event) {
    event.preventDefault();
    if (settingsBusy) return;
    setSettingsBusy(true);
    try {
      const result = await authedFetch("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          email: settings.email,
          whatsapp: settings.whatsapp,
          city: settings.city,
          address: settings.address,
          instagram: settings.instagram,
          founderInstagram: settings.founderInstagram
        })
      });
      setSettings({ ...emptySettings, ...result.settings });
      notify("Site settings saved.");
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSettingsBusy(false);
    }
  }

  const filteredLeads = leads.filter((item) => {
    const query = leadSearch.trim().toLowerCase();
    if (!query) return true;
    return JSON.stringify(item).toLowerCase().includes(query);
  });

  if (!token) {
    return (
      <section className="admin-shell section-pad">
        <div className="admin-auth-card">
          <Link className="text-link admin-back" href="/"><ArrowLeft size={14} /> Back to website</Link>
          <span className="eyebrow">Bardapure Admin · Supabase Auth</span>
          <h1>Sign in to <em>manage.</em></h1>
          <p>Manage events, leads, creator registrations, community reviews, and footer settings with your authorized Supabase account.</p>

          {!supabaseConfigured && (
            <div className="admin-notice" role="status">
              <strong>Supabase setup required</strong>
              <span>Set <code>SUPABASE_URL</code>, <code>SUPABASE_PUBLISHABLE_KEY</code>, <code>SUPABASE_SECRET_KEY</code>, and <code>ADMIN_EMAILS</code> in your environment, then run both SQL migrations in <code>supabase/migrations/</code>.</span>
            </div>
          )}

          <form className="admin-login-form" onSubmit={handleLogin}>
            <label>
              Admin email
              <input
                required
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(event) => setLoginEmail(event.target.value)}
                placeholder="you@domain.com"
              />
            </label>
            <label>
              Password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                placeholder="••••••••"
              />
            </label>
            {loginError && <p className="admin-error" role="alert">{loginError}</p>}
            <button className="button-link button-link--dark" type="submit" disabled={loginBusy}>
              <span>{loginBusy ? "Signing in…" : "Sign in"}</span>
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="admin-shell section-pad">
      <header className="admin-header">
        <div>
          <span className="eyebrow">Bardapure Admin · {user?.email}</span>
          <h1>Studio <em>control.</em></h1>
        </div>
        <div className="admin-header__actions">
          <Link className="admin-icon-btn" href="/"><ArrowLeft size={14} /> View site</Link>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={() => {
              loadSummary().catch(() => {});
              if (activeTab === "events") loadEvents().catch(() => {});
              if (activeTab === "portfolio") loadPortfolio();
              if (activeTab === "leads") loadLeads(leadType);
              if (activeTab === "reviews") loadReviews();
              if (activeTab === "settings") loadSettings();
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="admin-icon-btn admin-icon-btn--dark" onClick={signOut}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </header>

      {summary && (
        <div className="admin-metrics" aria-label="Workspace summary">
          <article><strong>{summary.publishedEvents}</strong><span>Published events</span></article>
          <article><strong>{summary.enquiries}</strong><span>Brand enquiries</span></article>
          <article><strong>{summary.creators}</strong><span>Creator profiles</span></article>
          <article><strong>{summary.ifi + summary.meetup}</strong><span>IFI &amp; Meet-Up</span></article>
          <article><strong>{summary.feedback}</strong><span>Feedback notes</span></article>
          <article><strong>{summary.reviews}</strong><span>Community reviews</span></article>
        </div>
      )}

      <nav className="admin-tabs" role="tablist" aria-label="Admin sections">
        {[
          ["events", "Events", CalendarDays],
          ["portfolio", "Portfolio", Briefcase],
          ["leads", "Leads & Forms", Inbox],
          ["reviews", "Community Reviews", MessageSquare],
          ["settings", "Site Settings", Settings]
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={activeTab === id ? "is-active" : undefined}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={15} aria-hidden="true" /> {label}
          </button>
        ))}
      </nav>

      {activeTab === "events" && (
        <div className="admin-grid">
          <form className="admin-panel" onSubmit={saveEvent}>
            <div className="admin-panel__head">
              <h2>{editingEventId ? "Edit event" : "Create event"}</h2>
              {editingEventId && (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => { setEditingEventId(""); setEventForm(emptyEvent); }}
                >
                  Cancel edit
                </button>
              )}
            </div>
            <div className="admin-form-grid">
              <label className="admin-span-2">Title<input required value={eventForm.title} onChange={(e) => setEventForm((p) => ({ ...p, title: e.target.value }))} /></label>
              <label>Date<input required type="date" value={eventForm.date} onChange={(e) => setEventForm((p) => ({ ...p, date: e.target.value }))} /></label>
              <label>City<input required value={eventForm.city} onChange={(e) => setEventForm((p) => ({ ...p, city: e.target.value }))} /></label>
              <label>Entry type
                <select value={eventForm.registration_type} onChange={(e) => setEventForm((p) => ({ ...p, registration_type: e.target.value }))}>
                  <option value="free">Free entry</option>
                  <option value="paid">Paid registration</option>
                </select>
              </label>
              <label>Status
                <select value={eventForm.status} onChange={(e) => setEventForm((p) => ({ ...p, status: e.target.value }))}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </label>
              <label className="admin-span-2">Poster image URL (https://)<input type="url" placeholder="https://" value={eventForm.poster_url} onChange={(e) => setEventForm((p) => ({ ...p, poster_url: e.target.value }))} /></label>
              <label className="admin-span-2">Registration link (optional)<input type="url" placeholder="https://" value={eventForm.registration_link} onChange={(e) => setEventForm((p) => ({ ...p, registration_link: e.target.value }))} /></label>
              <label className="admin-span-2">Description<textarea required rows={3} value={eventForm.description} onChange={(e) => setEventForm((p) => ({ ...p, description: e.target.value }))} /></label>
            </div>
            <button className="button-link button-link--dark" type="submit" disabled={eventBusy}>
              <span><Plus size={14} aria-hidden="true" /> {eventBusy ? "Saving…" : editingEventId ? "Save changes" : "Add event"}</span>
            </button>
          </form>

          <div className="admin-panel">
            <div className="admin-panel__head">
              <h2>All events ({events.length})</h2>
            </div>
            <div className="admin-list">
              {events.length === 0 && <p className="admin-empty">No events yet. Add your first upcoming event on the left.</p>}
              {events.map((item) => (
                <article className="admin-item" key={item.id}>
                  <div>
                    <span className={`admin-badge admin-badge--${item.status}`}>{item.status}</span>
                    <h3>{item.title}</h3>
                    <p>{formatDate(item.date)} · {item.city} · {item.registration_type === "free" ? "Free" : "Paid"}</p>
                  </div>
                  <div className="admin-item__actions">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEventId(item.id);
                        setEventForm({
                          title: item.title,
                          date: item.date,
                          city: item.city,
                          poster_url: item.poster_url || "",
                          description: item.description,
                          registration_type: item.registration_type,
                          registration_link: item.registration_link || "",
                          status: item.status
                        });
                      }}
                    >
                      Edit
                    </button>
                    <button type="button" onClick={() => toggleEventStatus(item)}>
                      {item.status === "published" ? "Unpublish" : "Publish"}
                    </button>
                    <button type="button" className="is-danger" onClick={() => deleteEvent(item.id)} aria-label={`Delete ${item.title}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "portfolio" && (
        <AdminPortfolioPanel
          items={portfolioItems}
          authedFetch={authedFetch}
          onReload={loadPortfolio}
          notify={notify}
        />
      )}

      {activeTab === "leads" && (
        <div className="admin-panel">
          <div className="admin-panel__head admin-panel__head--wrap">
            <div className="admin-subtabs" role="group" aria-label="Lead categories">
              {leadTabs.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={leadType === id ? "is-active" : undefined}
                  onClick={() => { setLeadType(id); setSelectedLead(null); }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="admin-leads-tools">
              <input
                type="search"
                className="admin-search"
                placeholder="Search name, city, email…"
                value={leadSearch}
                onChange={(event) => setLeadSearch(event.target.value)}
              />
              <button
                type="button"
                className="admin-export-btn"
                onClick={exportLeadsCsv}
                disabled={leadsLoading || filteredLeads.length === 0}
              >
                <Download size={13} aria-hidden="true" /> Export CSV
              </button>
            </div>
          </div>

          {leadsLoading && <p className="admin-empty">Loading {leadType}…</p>}
          {!leadsLoading && filteredLeads.length === 0 && <p className="admin-empty">No submissions found.</p>}

          <div className="admin-list">
            {!leadsLoading && filteredLeads.map((item) => {
              const isProject = leadType === "ifi" || leadType === "meetup";
              const statusOptions = isProject ? projectStatuses : standardStatuses;
              const currentStatus = isProject ? item.registration_status : item.status;
              const displayName = item.name || item.full_name || "Anonymous";
              const detailText = item.message || item.skills || item.key_skills || item.what_went_well || item.what_to_improve || "";

              return (
                <article className="admin-item admin-item--lead" key={item.id}>
                  <div>
                    <div className="admin-item__meta">
                      <strong>{displayName}</strong>
                      <span>{formatDate(item.created_at)}</span>
                      {item.reference_number && <span className="admin-badge">{item.reference_number}</span>}
                      {item.category && <span className="admin-badge">{item.category}</span>}
                      {item.rating && <span className="admin-badge">{item.rating}/5 ★</span>}
                    </div>
                    <p className="admin-item__contact">
                      {[item.email || item.attendee_email, item.phone || item.attendee_phone, item.city, item.organisation || item.client_project || item.event]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {detailText && <p className="admin-item__body">{detailText}</p>}
                  </div>
                  <div className="admin-item__actions">
                    <button
                      type="button"
                      onClick={() => setSelectedLead(item)}
                      aria-label={`View details for ${displayName}`}
                    >
                      <Eye size={13} aria-hidden="true" /> Details
                    </button>
                    <select
                      aria-label={`Status for ${displayName}`}
                      value={currentStatus || statusOptions[0]}
                      onChange={(event) => updateLeadStatus(item.id, event.target.value)}
                    >
                      {statusOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === "reviews" && (
        <div className="admin-panel">
          <div className="admin-panel__head">
            <h2>Community reviews ({reviews.length})</h2>
          </div>
          {reviewsLoading && <p className="admin-empty">Loading reviews…</p>}
          {!reviewsLoading && reviews.length === 0 && <p className="admin-empty">No community reviews yet.</p>}
          <div className="admin-list">
            {!reviewsLoading && reviews.map((review) => (
              <article className="admin-item admin-item--review" key={review.id}>
                <div>
                  <div className="admin-item__meta">
                    <strong>{review.name}</strong>
                    <span>{review.city}</span>
                    <span className="admin-badge">{review.category}</span>
                    <span>{review.likes} likes</span>
                    {review.is_sample && <span className="admin-badge">Sample</span>}
                  </div>
                  <p className="admin-item__body">“{review.quote}”</p>
                  {review.replies?.length > 0 && (
                    <div className="admin-replies">
                      {review.replies.map((reply) => (
                        <div className="admin-reply-row" key={reply.id}>
                          <p><strong>{reply.name}:</strong> {reply.reply_text}</p>
                          <button
                            type="button"
                            className="admin-reply-delete"
                            onClick={() => deleteReviewReply(review.id, reply.id)}
                            aria-label={`Delete reply by ${reply.name}`}
                          >
                            <Trash2 size={12} aria-hidden="true" /> Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <form className="admin-reply-form" onSubmit={(event) => postReviewReply(event, review.id)}>
                    <input
                      placeholder="Write an official reply…"
                      value={replyDrafts[review.id] || ""}
                      onChange={(event) => setReplyDrafts((prev) => ({ ...prev, [review.id]: event.target.value }))}
                    />
                    <button type="submit">Reply</button>
                  </form>
                </div>
                <div className="admin-item__actions">
                  <button type="button" className="is-danger" onClick={() => deleteReview(review.id)} aria-label={`Delete review by ${review.name}`}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === "settings" && (
        <form className="admin-panel admin-settings-panel" onSubmit={saveSettings}>
          <div className="admin-panel__head">
            <div>
              <h2>Footer &amp; contact settings</h2>
              <p>Changes update the footer and Contact page immediately across the website.</p>
            </div>
          </div>
          <div className="admin-form-grid">
            <label>Public email<input type="email" value={settings.email} placeholder="hello@bardapure.com" onChange={(e) => setSettings((p) => ({ ...p, email: e.target.value }))} /></label>
            <label>WhatsApp enquiry number<input type="tel" value={settings.whatsapp} placeholder="+91 98765 43210" onChange={(e) => setSettings((p) => ({ ...p, whatsapp: e.target.value }))} /></label>
            <label>Primary city<input value={settings.city} placeholder="Bidar, Karnataka" onChange={(e) => setSettings((p) => ({ ...p, city: e.target.value }))} /></label>
            <label>Studio address (optional)<input value={settings.address} placeholder="Displayed next to city in footer" onChange={(e) => setSettings((p) => ({ ...p, address: e.target.value }))} /></label>
            <label>Instagram URL<input type="url" value={settings.instagram} placeholder="https://www.instagram.com/..." onChange={(e) => setSettings((p) => ({ ...p, instagram: e.target.value }))} /></label>
            <label>Founder Instagram URL<input type="url" value={settings.founderInstagram} placeholder="https://www.instagram.com/..." onChange={(e) => setSettings((p) => ({ ...p, founderInstagram: e.target.value }))} /></label>
          </div>
          <div className="admin-settings-note">
            <Users size={15} aria-hidden="true" />
            <span>The WhatsApp number opens a pre-filled enquiry chat instead of exposing a raw telephone link.</span>
          </div>
          <button className="button-link button-link--dark" type="submit" disabled={settingsBusy}>
            <span><CheckCircle2 size={15} aria-hidden="true" /> {settingsBusy ? "Saving…" : "Save site settings"}</span>
          </button>
        </form>
      )}

      {selectedLead && (
        <AdminLeadDrawer
          lead={selectedLead}
          leadType={leadType}
          statusOptions={leadType === "ifi" || leadType === "meetup" ? projectStatuses : standardStatuses}
          currentStatus={leadType === "ifi" || leadType === "meetup" ? selectedLead.registration_status : selectedLead.status}
          authedFetch={authedFetch}
          onStatusChange={updateLeadStatus}
          onClose={() => setSelectedLead(null)}
        />
      )}
    </section>
  );
}
