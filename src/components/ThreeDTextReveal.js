"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

function normalizeLines(lines) {
  return lines
    .map((line) => {
      if (typeof line === "string") return { text: line, italic: false };
      return { text: String(line?.text || ""), italic: Boolean(line?.italic) };
    })
    .filter((line) => line.text.trim().length > 0);
}

export default function ThreeDTextReveal({
  as = "h2",
  id,
  lines = [],
  className = "",
  stagger = 0.055,
  mode = "words",
  immediate = false
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduceMotion = useReducedMotion();
  const normalized = normalizeLines(lines);
  const shouldAnimate = immediate || inView;
  const Tag = as;

  if (!normalized.length) return null;

  const accessibleText = normalized.map((line) => line.text.trim()).join(" ");
  let unitIndex = 0;

  return (
    <Tag
      ref={ref}
      id={id}
      aria-label={accessibleText}
      className={`reveal-3d${mode === "chars" ? " reveal-3d--chars" : ""}${className ? ` ${className}` : ""}`}
    >
      {normalized.map((line, lineIndex) => {
        const words = line.text.split(/\s+/).filter(Boolean);

        return (
          <span className="reveal-3d__line" aria-hidden="true" key={`${lineIndex}-${line.text}`}>
            {words.map((word, wordIdx) => {
              if (mode === "chars") {
                const chars = Array.from(word);
                return (
                  <span className="reveal-3d__slot" key={`${lineIndex}-${wordIdx}-${word}`}>
                    {chars.map((char, charIdx) => {
                      const current = unitIndex;
                      unitIndex += 1;
                      const glyph = line.italic ? <em>{char}</em> : char;

                      if (reduceMotion) {
                        return (
                          <span className="reveal-3d__char" key={`${lineIndex}-${wordIdx}-${charIdx}`}>
                            {glyph}
                          </span>
                        );
                      }

                      return (
                        <motion.span
                          className="reveal-3d__char"
                          key={`${lineIndex}-${wordIdx}-${charIdx}`}
                          initial={{ opacity: 0, rotateX: -88, y: "42%", z: -48 }}
                          animate={
                            shouldAnimate
                              ? { opacity: 1, rotateX: 0, y: "0%", z: 0 }
                              : { opacity: 0, rotateX: -88, y: "42%", z: -48 }
                          }
                          transition={{
                            type: "spring",
                            stiffness: 240,
                            damping: 24,
                            mass: 0.72,
                            delay: Math.min(current * Math.min(stagger, 0.032), 0.55)
                          }}
                        >
                          {glyph}
                        </motion.span>
                      );
                    })}
                  </span>
                );
              }

              const current = unitIndex;
              unitIndex += 1;
              const content = line.italic ? <em>{word}</em> : word;

              if (reduceMotion) {
                return (
                  <span className="reveal-3d__slot" key={`${lineIndex}-${wordIdx}-${word}`}>
                    <span className="reveal-3d__word">{content}</span>
                  </span>
                );
              }

              return (
                <span className="reveal-3d__slot" key={`${lineIndex}-${wordIdx}-${word}`}>
                  <motion.span
                    className="reveal-3d__word"
                    initial={{ opacity: 0, rotateX: -84, y: "40%", z: -56 }}
                    animate={
                      shouldAnimate
                        ? { opacity: 1, rotateX: 0, y: "0%", z: 0 }
                        : { opacity: 0, rotateX: -84, y: "40%", z: -56 }
                    }
                    transition={{
                      type: "spring",
                      stiffness: 210,
                      damping: 22,
                      mass: 0.85,
                      delay: Math.min(current * stagger, 0.45)
                    }}
                  >
                    {content}
                  </motion.span>
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}
