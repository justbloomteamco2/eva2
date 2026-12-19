"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";

const slides = [
  {
    title: "Flying Flea",
    detail: "Royal Enfield · Bengaluru",
    src: "/images/instagram/flying-flea-ride-reel.jpg",
    alt: "Royal Enfield Flying Flea experiential ride showcase in Bengaluru",
    slug: "royal-enfield-flying-flea-ride",
    href: "https://www.instagram.com/sagar_bardapure_official/reel/DXHJQW0j90S/"
  },
  {
    title: "BlackBerrys on campus",
    detail: "Campus activation · Across India",
    src: "/images/instagram/blackberry-campus-campaign.jpg",
    alt: "BlackBerrys campus activation campaign produced by Bardapure Productions",
    href: "https://www.instagram.com/p/DdtWFDvzIgI/"
  },
  {
    title: "Aprilia campus campaign",
    detail: "Campus activation · Hyderabad",
    src: "/images/instagram/aprilia-campus-campaign.jpg",
    alt: "Aprilia campus campaign produced in Hyderabad",
    slug: "aprilia-campus-campaign-hyderabad",
    href: "https://www.instagram.com/sagar_bardapure_official/p/DWje7qiD0Kk/"
  },
  {
    title: "Air Force Station",
    detail: "Event production · Bidar",
    src: "/images/instagram/indian-air-force-event.jpg",
    alt: "Event production at Bidar Air Force Station",
    slug: "air-force-station-events-bidar",
    href: "https://www.instagram.com/sagar_bardapure_official/reel/DT78widDyu9/"
  },
  {
    title: "Green Dot Ball",
    detail: "Tata IPL · Sustainability campaign",
    src: "/images/instagram/tata-ipl-green-dot-ball.jpg",
    alt: "Tata IPL Green Dot Ball campaign visual",
    slug: "tata-ipl-green-dot-ball",
    href: "https://www.instagram.com/bardapure_production_official/p/DV3DouQkwQE/"
  }
];

export default function HeroReelCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const activeSlide = slides[activeIndex];
  const isPlaying = !paused && pageVisible;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPaused(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState === "visible");
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPlaying]);

  function moveSlide(direction) {
    setActiveIndex((current) => (current + direction + slides.length) % slides.length);
  }

  return (
    <div className="hero-reel" role="region" aria-roledescription="carousel" aria-label="Featured campaign highlights">
      <div className="hero-reel__frame">
        {slides.map((slide, index) => (
          <div
            key={slide.src}
            className={`hero-reel__slide${index === activeIndex ? " is-active" : ""}`}
            aria-hidden={index !== activeIndex}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              sizes="100vw"
              priority={index === 0}
              unoptimized
              className="hero-reel__image"
            />
          </div>
        ))}
      </div>
      <div className="hero-reel__veil" aria-hidden="true" />
      <span className="hero-reel__live"><i /> Bardapure / on the ground</span>
      <div className="hero-reel__caption" aria-live="polite">
        <div className="hero-reel__progress">
          <span>{String(activeIndex + 1).padStart(2, "0")} <i>/</i> {String(slides.length).padStart(2, "0")}</span>
          <div className="hero-reel__dots" role="tablist" aria-label="Choose campaign slide">
            {slides.map((slide, index) => (
              <button
                key={slide.title}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={`Show slide ${index + 1}: ${slide.title}`}
                className={index === activeIndex ? "is-active" : ""}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
        </div>
        {activeSlide.slug ? (
          <Link className="hero-reel__source" href={`/work/${activeSlide.slug}`}>
            <strong>{activeSlide.title}</strong>
            <small>{activeSlide.detail} · View case study <ArrowUpRight size={13} /></small>
          </Link>
        ) : (
          <a className="hero-reel__source" href={activeSlide.href} target="_blank" rel="noreferrer">
            <strong>{activeSlide.title}</strong>
            <small>{activeSlide.detail} <ArrowUpRight size={13} /></small>
          </a>
        )}
      </div>
      <div className="hero-reel__controls" role="group" aria-label="Campaign carousel controls">
        <button type="button" onClick={() => moveSlide(-1)} aria-label="Previous campaign slide"><ArrowLeft size={17} /></button>
        <button type="button" onClick={() => setPaused((current) => !current)} aria-label={paused ? "Play campaign carousel" : "Pause campaign carousel"}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
        <button type="button" onClick={() => moveSlide(1)} aria-label="Next campaign slide"><ArrowRight size={17} /></button>
      </div>
    </div>
  );
}
