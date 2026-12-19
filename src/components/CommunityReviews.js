"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart, MessageSquare, PenLine, X } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import ThreeDTextReveal from "./ThreeDTextReveal";
import { readApiResponse } from "../lib/client-api";
import { getCommunityReviewPriority, rankCommunityReviews } from "../lib/community-review-ranking";

const PREFERENCE_KEY = "bardapure-community-review-category";
const reviewCategories = ["All", "Community", "Photography", "Events", "Talent"];

function formatReviewTime(review) {
  const elapsed = Date.now() - new Date(review.createdAt).getTime();
  if (!Number.isFinite(elapsed)) return "Recently";
  if (elapsed < 60_000) return "Just now";

  const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "always" });
  const units = [
    ["minute", 60_000],
    ["hour", 3_600_000],
    ["day", 86_400_000],
    ["week", 604_800_000],
    ["month", 2_629_746_000],
    ["year", 31_556_952_000]
  ];
  const [unit, duration] = units.find(([, value], index) =>
    index === units.length - 1 || elapsed < units[index + 1][1]
  );
  return relativeTime.format(-Math.floor(elapsed / duration), unit);
}

function mapRealtimeReview(row) {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    category: row.category,
    quote: row.quote,
    likes: row.likes,
    createdAt: row.created_at,
    isSample: row.is_sample,
    replies: []
  };
}

function mapRealtimeReply(row) {
  return {
    id: row.id,
    reviewId: row.review_id,
    name: row.name,
    replyText: row.reply_text,
    createdAt: row.created_at
  };
}

function SpringLikeButton({ liked, count, disabled, label, pulsing, onClick }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.button
      className={`community-note__like${liked ? " is-liked" : ""}`}
      type="button"
      aria-pressed={liked}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      whileHover={reduceMotion || disabled ? undefined : { scale: 1.07 }}
      whileTap={reduceMotion || disabled ? undefined : { scale: 0.86 }}
      transition={{ type: "spring", stiffness: 520, damping: 18 }}
    >
      <span className="community-note__heart-wrap" aria-hidden="true">
        <motion.span
          className="community-note__heart"
          animate={
            reduceMotion
              ? { scale: 1 }
              : pulsing
                ? { scale: [1, 1.48, 0.86, 1.16, 1], rotate: [0, -10, 8, -3, 0] }
                : { scale: 1, rotate: 0 }
          }
          transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
        >
          <Heart size={15} fill={liked ? "currentColor" : "none"} />
        </motion.span>
        {!reduceMotion && pulsing && (
          <motion.span
            className="community-note__like-burst"
            initial={{ scale: 0.55, opacity: 0.85 }}
            animate={{ scale: 2.15, opacity: 0 }}
            transition={{ duration: 0.52, ease: "easeOut" }}
          />
        )}
      </span>
      <motion.span
        key={count}
        className="community-note__like-count"
        initial={reduceMotion ? false : { y: -5, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 460, damping: 24 }}
      >
        {count}
      </motion.span>
    </motion.button>
  );
}

export default function CommunityReviews() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const priorityCategory = getCommunityReviewPriority(pathname || "");
  const [reviews, setReviews] = useState([]);
  const [likedIds, setLikedIds] = useState([]);
  const [preferredCategory, setPreferredCategory] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [composerOpen, setComposerOpen] = useState(false);
  const [openReplyIds, setOpenReplyIds] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingLikeId, setPendingLikeId] = useState("");
  const [pulseLikeId, setPulseLikeId] = useState("");
  const [status, setStatus] = useState("");
  const [liveStatus, setLiveStatus] = useState("Community notes");
  const [replyStatus, setReplyStatus] = useState({});
  const [pendingReplies, setPendingReplies] = useState({});

  useEffect(() => {
    try {
      setPreferredCategory(window.localStorage.getItem(PREFERENCE_KEY) || "");
    } catch (error) {
      console.error("Community review preference could not be read:", error);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadReviews() {
      setLoading(true);
      try {
        const searchParams = new URLSearchParams();
        if (activeCategory !== "All") {
          searchParams.set("category", activeCategory);
        } else if (priorityCategory) {
          searchParams.set("priorityCategory", priorityCategory);
        }
        if (reviewCategories.includes(preferredCategory)) {
          searchParams.set("preferredCategory", preferredCategory);
        }
        const queryString = searchParams.toString();
        const query = queryString ? `?${queryString}` : "";
        const response = await fetch(`/api/community-reviews${query}`, { cache: "no-store" });
        const result = await readApiResponse(response);
        if (!response.ok) throw new Error(result.error || "Reviews are temporarily unavailable.");
        if (!cancelled) {
          setReviews(result.reviews);
          setLikedIds(result.likedIds);
        }
      } catch (error) {
        if (!cancelled) setStatus(error.message || "Reviews are temporarily unavailable.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadReviews();

    return () => {
      cancelled = true;
    };
  }, [activeCategory, preferredCategory, priorityCategory]);

  useEffect(() => {
    let cancelled = false;
    let supabase;

    async function subscribeToLiveChanges() {
      try {
        const response = await fetch("/api/community-reviews/realtime-config", { cache: "no-store" });
        const config = await readApiResponse(response);
        if (!response.ok || !config.enabled || !config.url || !config.key) {
          if (!cancelled) setLiveStatus("Community notes");
          return;
        }
        if (cancelled) return;

        supabase = createClient(config.url, config.key);
        supabase.channel("community-review-feed")
          .on("postgres_changes", {
            event: "INSERT",
            schema: "public",
            table: "community_reviews"
          }, ({ new: row }) => {
            const incoming = mapRealtimeReview(row);
            setReviews((current) => {
              const optimisticMatch = current.find((item) =>
                item.optimistic
                && item.name === incoming.name
                && item.city === incoming.city
                && item.category === incoming.category
                && item.quote === incoming.quote);
              if (optimisticMatch) incoming.replies = optimisticMatch.replies || [];
              return [incoming, ...current.filter((item) =>
                item.id !== incoming.id && item.id !== optimisticMatch?.id
              )]
                .slice(0, 100);
            });
          })
          .on("postgres_changes", {
            event: "UPDATE",
            schema: "public",
            table: "community_reviews"
          }, ({ new: row }) => {
            setReviews((current) => current.map((review) =>
              review.id === row.id ? { ...review, likes: row.likes } : review
            ));
          })
          .on("postgres_changes", {
            event: "INSERT",
            schema: "public",
            table: "review_replies"
          }, ({ new: row }) => {
            const incoming = mapRealtimeReply(row);
            setReviews((current) => current.map((review) => {
              if (review.id !== incoming.reviewId) return review;
              const pendingMatch = (review.replies || []).find((reply) =>
                reply.optimistic && reply.name === incoming.name && reply.replyText === incoming.replyText);
              if (pendingMatch) {
                setPendingReplies((pending) => ({
                  ...pending,
                  [review.id]: pending[review.id] === pendingMatch.id ? "" : pending[review.id]
                }));
              }
              return {
                ...review,
                replies: [...(review.replies || []).filter((reply) =>
                  reply.id !== incoming.id && reply.id !== pendingMatch?.id
                ), incoming].sort((first, second) => first.createdAt.localeCompare(second.createdAt))
              };
            }));
          })
          .subscribe((channelStatus) => {
            if (channelStatus === "SUBSCRIBED") setLiveStatus("Live");
            if (channelStatus === "CHANNEL_ERROR" || channelStatus === "TIMED_OUT") {
              setLiveStatus("Community notes");
            }
          });
      } catch {
        if (!cancelled) setLiveStatus("Community notes");
      }
    }
    subscribeToLiveChanges();

    return () => {
      cancelled = true;
      if (supabase) supabase.removeAllChannels();
    };
  }, []);

  const sortedReviews = useMemo(() => rankCommunityReviews(
    reviews.filter((review) => activeCategory === "All" || review.category === activeCategory),
    {
      priorityCategory: activeCategory === "All" ? priorityCategory : "",
      preferredCategory: activeCategory === "All" ? preferredCategory : ""
    }
  ).slice(0, 6), [activeCategory, preferredCategory, priorityCategory, reviews]);

  function toggleReplyDrawer(reviewId) {
    setOpenReplyIds((current) => ({
      ...current,
      [reviewId]: !current[reviewId]
    }));
  }

  async function submitReview(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const body = {
      name: String(formData.get("name") || ""),
      city: String(formData.get("city") || ""),
      category: String(formData.get("category") || ""),
      quote: String(formData.get("review") || "")
    };
    const optimisticReview = {
      ...body,
      id: `pending-${crypto.randomUUID()}`,
      likes: 0,
      createdAt: new Date().toISOString(),
      isSample: false,
      optimistic: true,
      replies: []
    };
    setReviews((current) => [optimisticReview, ...current].slice(0, 6));
    setSubmitting(true);
    setStatus("");
    try {
      const response = await fetch("/api/community-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "We couldn’t save your review.");
      setReviews((current) => [result.review, ...current.filter((item) =>
        item.id !== optimisticReview.id
        && item.id !== result.review.id
        && !(item.optimistic && item.name === result.review.name
          && item.city === result.review.city && item.category === result.review.category
          && item.quote === result.review.quote)
      )]
        .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
        .slice(0, 6));
      setPreferredCategory(result.review.category);
      try {
        window.localStorage.setItem(PREFERENCE_KEY, result.review.category);
      } catch (error) {
        console.error("Community review preference could not be saved:", error);
      }
      setStatus("Thanks for sharing — your note is now live.");
      setComposerOpen(false);
      form.reset();
    } catch (error) {
      setReviews((current) => current.filter((item) => item.id !== optimisticReview.id));
      setStatus(error.message || "We couldn’t save your review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitReply(event, review) {
    event.preventDefault();
    if (pendingReplies[review.id]) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const body = {
      name: String(formData.get("replyName") || ""),
      replyText: String(formData.get("replyText") || "")
    };
    const optimisticReply = {
      ...body,
      id: `pending-${crypto.randomUUID()}`,
      reviewId: review.id,
      createdAt: new Date().toISOString(),
      optimistic: true
    };
    setPendingReplies((current) => ({ ...current, [review.id]: optimisticReply.id }));
    setReplyStatus((current) => ({ ...current, [review.id]: "" }));
    setReviews((current) => current.map((item) => item.id === review.id
      ? { ...item, replies: [...(item.replies || []), optimisticReply] }
      : item));
    form.reset();

    try {
      const response = await fetch(`/api/community-reviews/${review.id}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "We couldn’t save your reply.");
      setReviews((current) => current.map((item) => item.id === review.id
        ? {
          ...item,
          replies: [...(item.replies || []).filter((reply) =>
            reply.id !== optimisticReply.id
            && reply.id !== result.reply.id
            && !(reply.optimistic && reply.name === result.reply.name && reply.replyText === result.reply.replyText)
          ), result.reply]
            .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
        }
        : item));
      setReplyStatus((current) => ({ ...current, [review.id]: "Reply posted." }));
      form.reset();
    } catch (error) {
      setReviews((current) => current.map((item) => item.id === review.id
        ? { ...item, replies: (item.replies || []).filter((reply) => reply.id !== optimisticReply.id) }
        : item));
      setReplyStatus((current) => ({
        ...current,
        [review.id]: error.message || "We couldn’t save your reply. Please try again."
      }));
    } finally {
      setPendingReplies((current) => ({ ...current, [review.id]: "" }));
    }
  }

  async function likeReview(review) {
    if (likedIds.includes(review.id) || pendingLikeId) return;
    setPulseLikeId(review.id);
    window.setTimeout(() => {
      setPulseLikeId((current) => (current === review.id ? "" : current));
    }, 620);

    setPendingLikeId(review.id);
    setStatus("");
    try {
      const response = await fetch(`/api/community-reviews/${review.id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}"
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "We couldn’t like this review.");
      setReviews((current) => current.map((item) => item.id === review.id
        ? { ...item, likes: result.likes }
        : item));
      setLikedIds((current) => current.includes(review.id) ? current : [...current, review.id]);
      setPreferredCategory(review.category);
      try {
        window.localStorage.setItem(PREFERENCE_KEY, review.category);
      } catch (error) {
        console.error("Community review preference could not be saved:", error);
      }
    } catch (error) {
      setStatus(error.message || "We couldn’t like this review. Please try again.");
    } finally {
      setPendingLikeId("");
    }
  }

  return (
    <section className="testimonials section-pad community-reviews" id="community-reviews" aria-labelledby="community-reviews-title">
      <div className="community-shell">
        <div className="community-header">
          <div className="community-header__copy">
            <div className="community-header__meta">
              <span className="eyebrow">Community / In their words</span>
              <span className="community-reviews__live" aria-live="polite">
                <span className={liveStatus === "Live" ? "is-live" : ""} />
                {liveStatus}
              </span>
            </div>
            <ThreeDTextReveal
              as="h2"
              id="community-reviews-title"
              className="community-header__title"
              lines={["Notes from people", { text: "we’ve worked with.", italic: true }]}
            />
          </div>
          <button
            type="button"
            className={`community-compose-toggle${composerOpen ? " is-open" : ""}`}
            aria-expanded={composerOpen}
            aria-controls="community-composer-panel"
            onClick={() => setComposerOpen((open) => !open)}
          >
            {composerOpen ? <X size={14} aria-hidden="true" /> : <PenLine size={14} aria-hidden="true" />}
            <span>{composerOpen ? "Close" : "Share a note"}</span>
          </button>
        </div>

        <AnimatePresence initial={false}>
          {composerOpen && (
            <motion.form
              id="community-composer-panel"
              className="community-review-form community-review-form--compact"
              onSubmit={submitReview}
              initial={reduceMotion ? false : { opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: "auto", marginTop: 20 }}
              exit={reduceMotion ? undefined : { opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="community-review-form__fields">
                <label>Your name<input required name="name" minLength={2} maxLength={80} autoComplete="name" placeholder="Full name" /></label>
                <label>City<input required name="city" minLength={2} maxLength={80} autoComplete="address-level2" placeholder="Bidar, Bengaluru…" /></label>
                <label>Category<select name="category" defaultValue="Community">
                  <option>Community</option>
                  <option>Photography</option>
                  <option>Events</option>
                  <option>Talent</option>
                </select></label>
                <label className="community-review-form__wide">Your note<textarea required name="review" minLength={5} maxLength={500} rows={2} placeholder="Share a quick moment from working with Bardapure…" /></label>
              </div>
              <div className="community-review-form__bar">
                <span className="community-reviews__notice">Initial entries are illustrative; new notes and likes are shared live.</span>
                <button className="button button--dark community-review-form__submit" type="submit" disabled={submitting}>
                  {submitting ? "Posting…" : "Post note"}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {status && <p className="community-review-form__status" aria-live="polite">{status}</p>}

        <div className="community-toolbar">
          <div className="community-review-filters" role="group" aria-label="Filter reviews by category">
            {reviewCategories.map((category) => (
              <button
                className={activeCategory === category ? "is-active" : ""}
                key={category}
                type="button"
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <span className="community-toolbar__count">
            {sortedReviews.length} {sortedReviews.length === 1 ? "note" : "notes"}
          </span>
        </div>

        <div className="community-notes-grid" aria-live="polite">
          {loading && <p className="community-reviews__loading">Loading community notes…</p>}
          {!loading && sortedReviews.map((review) => {
            const isLiked = likedIds.includes(review.id);
            const replyCount = review.replies?.length || 0;
            const repliesOpen = Boolean(openReplyIds[review.id]);
            return (
              <article className="community-card" key={review.id}>
                <header className="community-card__head">
                  <div className="community-note__avatar" aria-hidden="true">{review.name.trim().charAt(0).toUpperCase()}</div>
                  <div className="community-note__byline">
                    <strong>{review.name}</strong>
                    <span>{review.city} · <time dateTime={review.createdAt}>{formatReviewTime(review)}</time></span>
                  </div>
                  <span className="community-card__tag">{review.category}</span>
                </header>

                <blockquote className="community-card__quote">{review.quote}</blockquote>

                <footer className="community-card__foot">
                  <div className="community-card__actions">
                    <SpringLikeButton
                      liked={isLiked}
                      count={review.likes}
                      disabled={isLiked || Boolean(pendingLikeId)}
                      label={`${isLiked ? "Liked" : "Like"} ${review.name}'s note`}
                      pulsing={pulseLikeId === review.id}
                      onClick={() => likeReview(review)}
                    />
                    <button
                      type="button"
                      className={`community-card__reply-toggle${repliesOpen ? " is-open" : ""}`}
                      aria-expanded={repliesOpen}
                      onClick={() => toggleReplyDrawer(review.id)}
                    >
                      <MessageSquare size={14} aria-hidden="true" />
                      <span>{replyCount > 0 ? `${replyCount} ${replyCount === 1 ? "reply" : "replies"}` : "Reply"}</span>
                    </button>
                  </div>
                  {review.isSample && <span className="community-note__illustrative">Illustrative</span>}
                </footer>

                <AnimatePresence initial={false}>
                  {repliesOpen && (
                    <motion.div
                      className="community-card__thread"
                      initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {replyCount > 0 && (
                        <div className="community-note__replies" aria-label="Replies">
                          {review.replies.map((reply) => (
                            <div className="community-note__reply" key={reply.id}>
                              <div className="community-note__reply-avatar" aria-hidden="true">{reply.name.charAt(0).toUpperCase()}</div>
                              <div>
                                <p><strong>{reply.name}</strong>{reply.optimistic && <span> · Sending…</span>}</p>
                                <span>{reply.replyText}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <form className="community-note__reply-form" onSubmit={(event) => submitReply(event, review)}>
                        <input required name="replyName" minLength={2} maxLength={80} aria-label="Your name for reply" placeholder="Your name" />
                        <input required name="replyText" minLength={2} maxLength={500} aria-label="Write a reply" placeholder="Write a reply…" />
                        <button type="submit" disabled={Boolean(pendingReplies[review.id])}>
                          {pendingReplies[review.id] ? "…" : "Send"}
                        </button>
                        {replyStatus[review.id] && (
                          <span className="community-note__reply-status" aria-live="polite">{replyStatus[review.id]}</span>
                        )}
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
          {!loading && sortedReviews.length === 0 && (
            <p className="community-reviews__empty">No notes in this category yet. Click &ldquo;Share a note&rdquo; above to add the first one.</p>
          )}
        </div>
      </div>
    </section>
  );
}
