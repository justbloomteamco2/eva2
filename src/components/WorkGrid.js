"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Layers, Play } from "lucide-react";
import { useState } from "react";
import MotionReveal from "./MotionReveal";

function CampaignTile({ post, index }) {
  function playVideo(event) {
    const player = event.currentTarget.querySelector("video");
    if (!player) return;
    const playback = player.play();
    if (playback) {
      playback.catch((error) => {
        if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
          console.error("Campaign preview could not be played.", error);
        }
      });
    }
  }

  function pauseVideo(event) {
    const player = event.currentTarget.querySelector("video");
    if (!player) return;
    player.pause();
    player.currentTime = 0;
  }

  const FormatIcon = post.format === "Reel" ? Play : Layers;
  const detailHref = post.slug ? `/work/${post.slug}` : post.href;

  return (
    <MotionReveal
      as="article"
      className={`campaign-tile campaign-tile--${index + 1}`}
      style={{ "--card-index": index }}
      onPointerEnter={playVideo}
      onPointerLeave={pauseVideo}
      delay={(index % 5) * 0.06}
    >
      <Link
        className="campaign-tile__link"
        href={detailHref}
        aria-label={`${post.title}, ${post.format}. View case study.`}
      >
        <div className="campaign-tile__visual">
          <Image
            src={post.image}
            alt={post.alt}
            fill
            sizes="(max-width: 640px) 88vw, (max-width: 1000px) 48vw, 30vw"
            priority={index === 0}
            unoptimized
          />
          {post.video && (
            <video className="campaign-tile__video" muted playsInline loop preload="none" aria-hidden="true">
              <source src={post.video} type="video/mp4" />
            </video>
          )}
          <span className="campaign-tile__format"><FormatIcon aria-hidden="true" /><span className="sr-only">{post.format}</span></span>
          <span className="campaign-tile__overlay">
            <span>{post.category} · {post.location}</span>
            <strong>{post.title}</strong>
            <span>View case study <ArrowUpRight size={13} /></span>
          </span>
        </div>
      </Link>
      <div className="campaign-tile__caption">
        <Link href={detailHref}>
          <strong>{post.title}</strong>
          <span>{post.category} · {post.location}</span>
        </Link>
        <a
          className="campaign-tile__instagram"
          href={post.href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${post.title} on Instagram`}
        >
          Instagram <ArrowUpRight size={12} aria-hidden="true" />
        </a>
      </div>
    </MotionReveal>
  );
}

export default function WorkGrid({ items, compact = false }) {
  const projects = compact ? items.slice(0, 4) : items;
  const categories = ["All work", ...new Set(projects.map((post) => post.category))];
  const [activeCategory, setActiveCategory] = useState("All work");
  const filteredProjects = activeCategory === "All work"
    ? projects
    : projects.filter((project) => project.category === activeCategory);

  return (
    <>
      {!compact && (
        <div className="campaign-filters" role="group" aria-label="Filter campaigns by category">
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              aria-pressed={activeCategory === category}
              onClick={() => setActiveCategory(category)}
            >
              {category}
              <span>{category === "All work" ? projects.length : projects.filter((project) => project.category === category).length}</span>
            </button>
          ))}
        </div>
      )}
      {!compact && (
        <p className="campaign-results" role="status" aria-live="polite">
          Showing {filteredProjects.length} {filteredProjects.length === 1 ? "project" : "projects"}
          {activeCategory !== "All work" ? ` in ${activeCategory}` : ""}
        </p>
      )}
      <div className={`campaign-grid${compact ? " campaign-grid--compact" : ""}`}>
        {filteredProjects.length ? filteredProjects.map((post, index) => (
          <CampaignTile key={post.slug || post.href} post={post} index={index} />
        )) : (
          <p className="campaign-empty">No projects in this category yet. Try another filter.</p>
        )}
      </div>
    </>
  );
}
