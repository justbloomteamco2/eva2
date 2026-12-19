"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "bp-theme";

function readInitialTheme() {
  if (typeof document !== "undefined" && document.documentElement.dataset.theme === "dark") {
    return "dark";
  }
  return "cream";
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState("cream");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTheme(readInitialTheme());
    setMounted(true);

    function handleStorage(event) {
      if (event.key !== STORAGE_KEY) return;
      const next = event.newValue === "dark" ? "dark" : "cream";
      document.documentElement.dataset.theme = next;
      setTheme(next);
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "cream" : "dark";
    const root = document.documentElement;
    root.classList.add("theme-transitioning");
    root.dataset.theme = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage quota or private browsing restrictions.
    }
    setTheme(next);
    window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, 380);
  }

  const isDark = mounted && theme === "dark";
  const nextLabel = isDark ? "Switch to cream mode" : "Switch to dark luxury mode";

  return (
    <button
      type="button"
      className={`theme-toggle${isDark ? " is-dark" : ""}`}
      aria-label={nextLabel}
      aria-pressed={isDark}
      title={nextLabel}
      onClick={toggleTheme}
    >
      <span className="theme-toggle__icon" aria-hidden="true">
        <span className="theme-toggle__glyph theme-toggle__glyph--moon">
          <Moon size={14} />
        </span>
        <span className="theme-toggle__glyph theme-toggle__glyph--sun">
          <Sun size={14} />
        </span>
      </span>
      <span className="theme-toggle__label">{isDark ? "Cream" : "Dark"}</span>
    </button>
  );
}
