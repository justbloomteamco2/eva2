"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

const emptyPortfolio = {
  slug: "",
  title: "",
  category: "Brand Activation",
  location: "Bidar",
  year: "2026",
  format: "Reel",
  image_url: "/images/instagram/royal-enfield-flying-flea-ride.jpg",
  video_url: "",
  alt_text: "",
  instagram_url: "",
  enquiry_category: "Brand partnership",
  summary: "",
  challenge: "",
  execution: "",
  deliverablesText: "",
  sort_order: 0,
  is_published: true
};

export default function AdminPortfolioPanel({ items, authedFetch, onReload, notify }) {
  const [form, setForm] = useState(emptyPortfolio);
  const [editingId, setEditingId] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSave(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const payload = {
        slug: form.slug.trim().toLowerCase(),
        title: form.title.trim(),
        category: form.category.trim(),
        location: form.location.trim(),
        year: form.year.trim(),
        format: form.format,
        image_url: form.image_url.trim(),
        video_url: form.video_url.trim() || null,
        alt_text: form.alt_text.trim(),
        instagram_url: form.instagram_url.trim() || null,
        enquiry_category: form.enquiry_category.trim(),
        summary: form.summary.trim(),
        challenge: form.challenge.trim(),
        execution: form.execution.trim(),
        deliverables: form.deliverablesText
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        sort_order: Number(form.sort_order) || 0,
        is_published: Boolean(form.is_published)
      };

      const endpoint = editingId ? `/api/admin/portfolio/${editingId}` : "/api/admin/portfolio";
      const method = editingId ? "PATCH" : "POST";
      await authedFetch(endpoint, { method, body: JSON.stringify(payload) });
      setForm(emptyPortfolio);
      setEditingId("");
      await onReload();
      notify(editingId ? "Case study updated." : "Case study added.");
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(item) {
    try {
      await authedFetch(`/api/admin/portfolio/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_published: !item.is_published })
      });
      await onReload();
      notify(!item.is_published ? "Case study published." : "Case study hidden.");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function deleteItem(id) {
    try {
      await authedFetch(`/api/admin/portfolio/${id}`, { method: "DELETE" });
      if (editingId === id) {
        setEditingId("");
        setForm(emptyPortfolio);
      }
      await onReload();
      notify("Case study deleted.");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  return (
    <div className="admin-grid">
      <form className="admin-panel" onSubmit={handleSave}>
        <div className="admin-panel__head">
          <h2>{editingId ? "Edit case study" : "Add case study"}</h2>
          {editingId && (
            <button
              type="button"
              className="text-link"
              onClick={() => { setEditingId(""); setForm(emptyPortfolio); }}
            >
              Cancel edit
            </button>
          )}
        </div>
        <div className="admin-form-grid">
          <label className="admin-span-2">Title<input required value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} /></label>
          <label>URL slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="royal-enfield-launch" value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} /></label>
          <label>Category<input required value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} /></label>
          <label>Location<input required value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} /></label>
          <label>Year<input placeholder="2026" value={form.year} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} /></label>
          <label>Format
            <select value={form.format} onChange={(e) => setForm((p) => ({ ...p, format: e.target.value }))}>
              <option value="Reel">Reel</option>
              <option value="Post">Post</option>
            </select>
          </label>
          <label>Sort order<input type="number" min={0} max={9999} value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} /></label>
          <label className="admin-span-2">Cover image URL (https:// or /images/...)<input required value={form.image_url} onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))} /></label>
          <label className="admin-span-2">Instagram URL (optional)<input type="url" placeholder="https://www.instagram.com/..." value={form.instagram_url} onChange={(e) => setForm((p) => ({ ...p, instagram_url: e.target.value }))} /></label>
          <label className="admin-span-2">Summary<textarea rows={2} value={form.summary} onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))} /></label>
          <label className="admin-span-2">Challenge / Brief<textarea rows={2} value={form.challenge} onChange={(e) => setForm((p) => ({ ...p, challenge: e.target.value }))} /></label>
          <label className="admin-span-2">Execution<textarea rows={2} value={form.execution} onChange={(e) => setForm((p) => ({ ...p, execution: e.target.value }))} /></label>
          <label className="admin-span-2">Deliverables (comma-separated)<input placeholder="Reels, Photography, On-ground crew" value={form.deliverablesText} onChange={(e) => setForm((p) => ({ ...p, deliverablesText: e.target.value }))} /></label>
          <label className="admin-span-2">Enquiry category<input value={form.enquiry_category} onChange={(e) => setForm((p) => ({ ...p, enquiry_category: e.target.value }))} /></label>
          <label className="admin-checkbox-label admin-span-2">
            <input type="checkbox" checked={form.is_published} onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))} />
            Published on /work and /work/[slug]
          </label>
        </div>
        <button className="button-link button-link--dark" type="submit" disabled={busy}>
          <span><Plus size={14} aria-hidden="true" /> {busy ? "Saving…" : editingId ? "Save changes" : "Add case study"}</span>
        </button>
      </form>

      <div className="admin-panel">
        <div className="admin-panel__head">
          <h2>Case studies ({items.length})</h2>
        </div>
        <p className="admin-empty" style={{ marginBottom: 12 }}>
          When at least one published row exists in <code>portfolio_items</code>, the website uses these entries for <code>/work</code>, case studies, and <code>/sitemap.xml</code>.
        </p>
        <div className="admin-list">
          {items.length === 0 && <p className="admin-empty">No database case studies yet. Currently displaying built-in portfolio defaults.</p>}
          {items.map((item) => (
            <article className="admin-item" key={item.id}>
              <div>
                <span className={`admin-badge admin-badge--${item.is_published ? "published" : "draft"}`}>
                  {item.is_published ? "published" : "hidden"}
                </span>
                <h3>{item.title}</h3>
                <p>/{item.slug} · {item.category} · {item.location} {item.year ? `· ${item.year}` : ""}</p>
              </div>
              <div className="admin-item__actions">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(item.id);
                    setForm({
                      slug: item.slug,
                      title: item.title,
                      category: item.category,
                      location: item.location,
                      year: item.year || "",
                      format: item.format || "Reel",
                      image_url: item.image_url,
                      video_url: item.video_url || "",
                      alt_text: item.alt_text || "",
                      instagram_url: item.instagram_url || "",
                      enquiry_category: item.enquiry_category || "Brand partnership",
                      summary: item.summary || "",
                      challenge: item.challenge || "",
                      execution: item.execution || "",
                      deliverablesText: Array.isArray(item.deliverables) ? item.deliverables.join(", ") : "",
                      sort_order: item.sort_order ?? 0,
                      is_published: Boolean(item.is_published)
                    });
                  }}
                >
                  Edit
                </button>
                <button type="button" onClick={() => togglePublish(item)}>
                  {item.is_published ? "Hide" : "Publish"}
                </button>
                <button type="button" className="is-danger" onClick={() => deleteItem(item.id)} aria-label={`Delete ${item.title}`}>
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
