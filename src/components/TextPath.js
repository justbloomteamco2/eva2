"use client";

import { useEffect, useId, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { advanceFlow, clampScrollBoost } from "../lib/text-path-math";

const PRIMARY_PATH = "M -160 80 C 190 12, 490 148, 840 80 C 1190 12, 1490 148, 1840 80";
const SECONDARY_PATH = "M -160 86 C 190 22, 490 154, 840 86 C 1190 22, 1490 154, 1840 86";

export default function TextPath({
  text = "Explore your ambitions  ✦  Bardapure Productions®  ✦  Brands · Events · Creators  ✦  Since 2018  ✦  ",
  path = PRIMARY_PATH,
  secondaryPath = SECONDARY_PATH,
  speed = 42,
  className = "",
  ariaLabel = "Bardapure Productions tagline ribbon"
}) {
  const containerRef = useRef(null);
  const textPathRef = useRef(null);
  const measureRef = useRef(null);
  const hoverRef = useRef(1);
  const boostRef = useRef(0);
  const offsetRef = useRef(0);
  const rawId = useId();
  const pathId = `bp-curve-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const reduceMotion = useReducedMotion();

  const repeated = `${text}${text}${text}`;

  useEffect(() => {
    if (reduceMotion) {
      textPathRef.current?.setAttribute("startOffset", "-40");
      return undefined;
    }

    let period = 920;
    const measurePeriod = () => {
      try {
        const measured = measureRef.current?.getComputedTextLength?.();
        if (measured && Number.isFinite(measured) && measured > 80) {
          period = measured;
        }
      } catch {
        // Keep safe default period when SVG text metrics aren't ready yet.
      }
    };
    measurePeriod();

    let lastScrollY = window.scrollY;
    let lastTime = performance.now();
    let rafId = 0;
    let isVisible = true;

    const startLoop = () => {
      if (rafId || !isVisible || document.visibilityState !== "visible") return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onScroll = () => {
      const currentY = window.scrollY;
      const dy = currentY - lastScrollY;
      lastScrollY = currentY;
      if (isVisible) {
        boostRef.current = clampScrollBoost(boostRef.current + dy * 4.2, 420);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") startLoop();
      else stopLoop();
    };

    function tick(now) {
      rafId = 0;
      if (!isVisible || document.visibilityState !== "visible") return;
      const dtSeconds = (now - lastTime) / 1000;
      lastTime = now;

      const step = advanceFlow({
        offset: offsetRef.current,
        period,
        dtSeconds,
        baseSpeed: speed,
        scrollBoost: boostRef.current,
        hoverFactor: hoverRef.current
      });

      offsetRef.current = step.offset;
      boostRef.current = step.scrollBoost;

      if (textPathRef.current) {
        textPathRef.current.setAttribute("startOffset", `${step.offset.toFixed(1)}`);
      }
      rafId = window.requestAnimationFrame(tick);
    }

    const observer =
      typeof IntersectionObserver !== "undefined" && containerRef.current
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((entry) => entry.isIntersecting);
              if (isVisible) startLoop();
              else stopLoop();
            },
            { rootMargin: "80px 0px" }
          )
        : null;

    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measurePeriod);
    document.addEventListener("visibilitychange", onVisibility);
    if (document.fonts?.ready) {
      document.fonts.ready.then(measurePeriod).catch(() => {});
    }
    startLoop();

    return () => {
      stopLoop();
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measurePeriod);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduceMotion, speed, text]);

  return (
    <div
      ref={containerRef}
      className={`text-path-band${className ? ` ${className}` : ""}`}
      role="img"
      aria-label={ariaLabel}
      onPointerEnter={() => {
        hoverRef.current = 0.24;
      }}
      onPointerLeave={() => {
        hoverRef.current = 1;
      }}
    >
      <svg viewBox="0 0 1440 148" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <path id={pathId} d={path} />
        </defs>
        {secondaryPath ? <path d={secondaryPath} className="text-path-band__guide text-path-band__guide--harmonic" /> : null}
        <path d={path} className="text-path-band__guide" />
        <text ref={measureRef} className="text-path-band__measure" x="-9999" y="-9999">
          {text}
        </text>
        <text className="text-path-band__text">
          <textPath ref={textPathRef} href={`#${pathId}`} startOffset="0">
            {repeated}
          </textPath>
        </text>
      </svg>
    </div>
  );
}
