/* ============================================================
   ORYTINGO — Core Theme System
   Reuses existing html.white-theme and Night Mode classes, logos, meta, and persistence.
============================================================ */
(() => {
  "use strict";

  const STORAGE_KEY = "orytingo_theme";
  const LIGHT_CLASS = "white-theme";
  const root = document.documentElement;

  const readStoredTheme = () => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  };

  const writeStoredTheme = (theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      /* Ignore storage errors in restricted browsing modes */
    }
  };

  const resolveInitialTheme = () => {
    const stored = readStoredTheme();
    if (stored === "dark" || stored === "light") {
      return stored;
    }
    const systemDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    return systemDark ? "dark" : "light";
  };

  const isDarkMode = () => !root.classList.contains(LIGHT_CLASS);

  const syncThemeMeta = (isDark) => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", isDark ? "#08090b" : "#ffffff");
    }
  };

  const syncThemeLogos = (isDark) => {
    document.querySelectorAll("img[data-light-src][data-dark-src]").forEach((img) => {
      const nextSrc = isDark
        ? img.getAttribute("data-dark-src")
        : img.getAttribute("data-light-src");
      if (nextSrc && img.getAttribute("src") !== nextSrc) {
        img.setAttribute("src", nextSrc);
      }
    });
  };

  const syncTrigger = (isDark) => {
    const trigger = document.getElementById("themeToggle");
    if (!trigger) return;
    const label = isDark ? "Switch to light mode" : "Switch to dark mode";
    trigger.setAttribute("aria-label", label);
    trigger.setAttribute("title", label);
    trigger.setAttribute("aria-pressed", isDark ? "true" : "false");
  };

  const applyTheme = (theme, persist = false) => {
    const isDark = theme === "dark";
    root.classList.toggle(LIGHT_CLASS, !isDark);

    if (persist) {
      writeStoredTheme(isDark ? "dark" : "light");
    }

    syncThemeMeta(isDark);
    syncThemeLogos(isDark);
    syncTrigger(isDark);

    document.dispatchEvent(
      new CustomEvent("orytingo:theme-change", {
        detail: { theme: isDark ? "dark" : "light", isLight: !isDark, isDark },
        bubbles: true
      })
    );
  };

  const initThemeState = () => {
    applyTheme(resolveInitialTheme(), false);
  };

  window.__orytingoTheme = {
    getTheme: () => (isDarkMode() ? "dark" : "light"),
    isDarkMode,
    applyTheme,
    syncTrigger
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeState);
  } else {
    initThemeState();
  }
})();
