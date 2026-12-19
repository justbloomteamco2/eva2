"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Move, RotateCcw } from "lucide-react";
import {
  applyRubberBand2D,
  clampPoint2D,
  computeDragTilt,
  computePanBounds,
  didDragExceedThreshold,
  stepMomentum2D
} from "../lib/draggable-grid-math";

const CANVAS_PAD_X = 48;
const CANVAS_PAD_Y = 32;

export default function DraggableGrid({ items = [], ariaLabel = "Interactive campaign archive" }) {
  const viewportRef = useRef(null);
  const planeRef = useRef(null);
  const rafRef = useRef(0);
  const initializedRef = useRef(false);
  const posRef = useRef({ x: 0, y: 0 });
  const velRef = useRef({ vx: 0, vy: 0 });
  const boundsRef = useRef({ minX: 0, maxX: 0, minY: 0, maxY: 0, centerX: 0, centerY: 0 });
  const dragRef = useRef({
    active: false,
    pointerId: null,
    pointerType: "mouse",
    startX: 0,
    startY: 0,
    startPosX: 0,
    startPosY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    moved: false
  });
  const [dragging, setDragging] = useState(false);
  const [isPanned, setIsPanned] = useState(false);

  const applyTransform = useCallback((x, y, vx = 0, vy = 0) => {
    posRef.current = { x, y };
    if (planeRef.current) {
      const { skewX, rotateX } = computeDragTilt(vx, vy, 2.1);
      planeRef.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) skewX(${skewX.toFixed(2)}deg) rotateX(${rotateX.toFixed(2)}deg)`;
    }
    const dx = Math.abs(x - boundsRef.current.centerX);
    const dy = Math.abs(y - boundsRef.current.centerY);
    const nextPanned = dx > 12 || dy > 12;
    setIsPanned((prev) => (prev === nextPanned ? prev : nextPanned));
  }, []);

  const measureBounds = useCallback(
    (recenter = false) => {
      const viewport = viewportRef.current;
      const plane = planeRef.current;
      if (!viewport || !plane) return;

      const xBounds = computePanBounds({
        contentSize: plane.scrollWidth,
        viewportSize: viewport.clientWidth,
        pad: 0
      });
      const yBounds = computePanBounds({
        contentSize: plane.scrollHeight,
        viewportSize: viewport.clientHeight,
        pad: 0
      });

      boundsRef.current = {
        minX: xBounds.min,
        maxX: xBounds.max,
        minY: yBounds.min,
        maxY: yBounds.max,
        centerX: xBounds.center,
        centerY: yBounds.center
      };

      if (recenter || !initializedRef.current) {
        initializedRef.current = true;
        applyTransform(xBounds.center, yBounds.center, 0, 0);
      } else {
        const clamped = clampPoint2D(posRef.current, boundsRef.current);
        applyTransform(clamped.x, clamped.y, 0, 0);
      }
    },
    [applyTransform]
  );

  useEffect(() => {
    measureBounds(true);
    const onResize = () => measureBounds(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [measureBounds, items.length]);

  const startMomentum = useCallback(() => {
    window.cancelAnimationFrame(rafRef.current);
    const tick = () => {
      const next = stepMomentum2D({
        x: posRef.current.x,
        y: posRef.current.y,
        vx: velRef.current.vx,
        vy: velRef.current.vy,
        bounds: boundsRef.current
      });
      velRef.current = { vx: next.vx, vy: next.vy };
      applyTransform(next.x, next.y, next.vx, next.vy);
      if (!next.settled) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [applyTransform]);

  function onPointerDown(event) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    window.cancelAnimationFrame(rafRef.current);
    velRef.current = { vx: 0, vy: 0 };
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      pointerType: event.pointerType || "mouse",
      startX: event.clientX,
      startY: event.clientY,
      startPosX: posRef.current.x,
      startPosY: posRef.current.y,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: performance.now(),
      moved: false
    };
    viewportRef.current?.setPointerCapture?.(event.pointerId);
    setDragging(true);
  }

  function onPointerMove(event) {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const isTouch = drag.pointerType === "touch";
    const dy = isTouch ? 0 : event.clientY - drag.startY;

    if (!drag.moved && didDragExceedThreshold(dx, isTouch ? 0 : event.clientY - drag.startY)) {
      drag.moved = true;
    }

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const stepX = event.clientX - drag.lastX;
    const stepY = isTouch ? 0 : event.clientY - drag.lastY;
    const vx = (stepX / dt) * 16.5;
    const vy = (stepY / dt) * 16.5;
    velRef.current = { vx, vy };
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastTime = now;

    const next = applyRubberBand2D(
      {
        x: drag.startPosX + dx,
        y: drag.startPosY + dy
      },
      boundsRef.current
    );
    applyTransform(next.x, next.y, vx, vy);
  }

  function endDrag(event) {
    const drag = dragRef.current;
    if (!drag.active) return;
    if (event?.pointerId != null && viewportRef.current?.hasPointerCapture?.(event.pointerId)) {
      viewportRef.current.releasePointerCapture(event.pointerId);
    }
    drag.active = false;
    setDragging(false);
    startMomentum();
  }

  function onClickCapture(event) {
    if (dragRef.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      dragRef.current.moved = false;
    }
  }

  function onWheel(event) {
    const useHorizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
    if (!useHorizontal) return;
    event.preventDefault();
    window.cancelAnimationFrame(rafRef.current);
    const delta = event.shiftKey && Math.abs(event.deltaX) < 1 ? event.deltaY : event.deltaX;
    velRef.current = { vx: -delta * 0.42, vy: 0 };
    startMomentum();
  }

  function glideTo(targetX, targetY) {
    const clamped = clampPoint2D({ x: targetX, y: targetY }, boundsRef.current);
    velRef.current = {
      vx: (clamped.x - posRef.current.x) * 0.088,
      vy: (clamped.y - posRef.current.y) * 0.088
    };
    startMomentum();
  }

  function nudge(dx, dy = 0) {
    const stepX = Math.max(240, (viewportRef.current?.clientWidth || 760) * 0.34);
    const stepY = Math.max(120, (viewportRef.current?.clientHeight || 460) * 0.32);
    glideTo(posRef.current.x + dx * stepX, posRef.current.y + dy * stepY);
  }

  function recenter() {
    glideTo(boundsRef.current.centerX, boundsRef.current.centerY);
  }

  function onKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      nudge(1, 0);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      nudge(-1, 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      nudge(0, 1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      nudge(0, -1);
    } else if (event.key === "Home" || event.key === "r" || event.key === "R") {
      event.preventDefault();
      recenter();
    }
  }

  if (!items.length) return null;

  return (
    <div className="draggable-grid" role="region" aria-roledescription="interactive gallery" aria-label={ariaLabel}>
      <div className="draggable-grid__bar">
        <span className="draggable-grid__hint">
          <Move size={14} aria-hidden="true" />
          <span>Drag in any direction to explore</span>
        </span>
        <div className="draggable-grid__controls" role="group" aria-label="Pan campaign grid">
          <button
            type="button"
            onClick={recenter}
            className="draggable-grid__reset"
            disabled={!isPanned}
            aria-label="Reset campaign grid view"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button type="button" onClick={() => nudge(1, 0)} aria-label="Pan campaigns left">
            <ArrowLeft size={15} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => nudge(-1, 0)} aria-label="Pan campaigns right">
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        className={`draggable-grid__viewport${dragging ? " is-dragging" : ""}`}
        tabIndex={0}
        aria-label="Draggable campaign grid canvas. Use arrow keys to pan or drag with pointer."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
      >
        <div
          ref={planeRef}
          className="draggable-grid__plane"
          style={{ padding: `${CANVAS_PAD_Y}px ${CANVAS_PAD_X}px` }}
        >
          {items.map((post, index) => {
            const href = post.slug ? `/work/${post.slug}` : post.href;
            const colIndex = Math.floor(index / 2);
            const isStaggered = colIndex % 2 === 1;

            return (
              <article
                className={`draggable-card${isStaggered ? " is-staggered" : ""}`}
                key={post.slug || post.href || post.title}
              >
                <Link className="draggable-card__link" href={href} draggable={false}>
                  <div className="draggable-card__media">
                    <Image
                      src={post.image}
                      alt={post.alt}
                      fill
                      sizes="(max-width: 640px) 78vw, 340px"
                      draggable={false}
                      unoptimized
                    />
                  </div>
                  <div className="draggable-card__meta">
                    <div className="draggable-card__copy">
                      <strong>{post.title}</strong>
                      <span className="draggable-card__sub">
                        <span>{post.category}</span>
                        {post.location ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{post.location}</span>
                          </>
                        ) : null}
                      </span>
                    </div>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
