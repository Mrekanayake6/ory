/* ============================================================
   ORYTINGO — Core Theme System
   Defaults to visitor device local time (18:00-05:59 Dark, 06:00-17:59 Light).
   Manual toggles persist only for the active browser/tab session (sessionStorage)
   and automatically reset to device time on browser close or day/night shift.
============================================================ */
(() => {
  "use strict";

  const LEGACY_STORAGE_KEY = "orytingo_theme";
  const SESSION_KEY = "orytingo_theme_session";
  const LIGHT_CLASS = "white-theme";
  const CHECK_INTERVAL_MS = 30000;
  const root = document.documentElement;

  const clearLegacyStoredTheme = () => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch (e) {
      /* Ignore storage errors in restricted browsing modes */
    }
  };

  const getTimeBasedTheme = (dateObj) => {
    const now = dateObj || new Date();
    const hour = now.getHours();
    return hour >= 18 || hour < 6 ? "dark" : "light";
  };

  const clearSessionOverride = () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {
      /* Ignore storage errors in restricted browsing modes */
    }
  };

  const readSessionOverride = (currentTimeTheme) => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;

      const parts = raw.split("|");
      const overrideTheme = parts[0];
      const baseTheme = parts[1];

      if (
        (overrideTheme === "dark" || overrideTheme === "light") &&
        (baseTheme === "dark" || baseTheme === "light") &&
        baseTheme === currentTimeTheme
      ) {
        return overrideTheme;
      }

      sessionStorage.removeItem(SESSION_KEY);
      return null;
    } catch (e) {
      return null;
    }
  };

  const writeSessionOverride = (theme) => {
    const timeTheme = getTimeBasedTheme();
    try {
      if (theme === timeTheme) {
        sessionStorage.removeItem(SESSION_KEY);
      } else {
        sessionStorage.setItem(SESSION_KEY, `${theme}|${timeTheme}`);
      }
    } catch (e) {
      /* Ignore storage errors in restricted browsing modes */
    }
  };

  const resolveCurrentTheme = () => {
    const timeTheme = getTimeBasedTheme();
    return readSessionOverride(timeTheme) || timeTheme;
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

  const applyTheme = (theme, persistSession = false) => {
    const isDark = theme === "dark";
    root.classList.toggle(LIGHT_CLASS, !isDark);

    if (persistSession) {
      writeSessionOverride(isDark ? "dark" : "light");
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

  const syncThemeWithDeviceTime = (forceSync = false) => {
    const nextTheme = resolveCurrentTheme();
    const activeTheme = isDarkMode() ? "dark" : "light";
    if (forceSync || nextTheme !== activeTheme) {
      applyTheme(nextTheme, false);
    }
  };

  const initThemeState = () => {
    clearLegacyStoredTheme();
    syncThemeWithDeviceTime(true);
  };

  window.__orytingoTheme = {
    getTheme: () => (isDarkMode() ? "dark" : "light"),
    getTimeBasedTheme,
    isDarkMode,
    applyTheme,
    syncThemeWithDeviceTime,
    clearSessionOverride,
    syncTrigger
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeState);
  } else {
    initThemeState();
  }

  window.addEventListener("pageshow", (event) => {
    syncThemeWithDeviceTime(Boolean(event && event.persisted));
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      syncThemeWithDeviceTime(false);
    }
  });

  window.addEventListener("focus", () => {
    syncThemeWithDeviceTime(false);
  });

  window.setInterval(() => {
    syncThemeWithDeviceTime(false);
  }, CHECK_INTERVAL_MS);
})();
