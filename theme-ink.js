/* ============================================================
   ORYTINGO — Ink-Drop View Transition Module
   Animates ::view-transition-new(root) with organic harmonic polygons
   centered on the navbar trigger button.
============================================================ */

const DURATION_MS = 1300;
const FRAME_COUNT = 48;
const POINT_COUNT = 80;
const INITIAL_RADIUS_PX = 6;
const AMP_EARLY = 0.26;
const AMP_LATE = 0.1;

let isAnimating = false;

const easeOutFluid = (t) => 1 - Math.pow(1 - t, 2.75);

const getCurrentIsDark = () => {
  if (window.__orytingoTheme && typeof window.__orytingoTheme.isDarkMode === "function") {
    return window.__orytingoTheme.isDarkMode();
  }
  return !document.documentElement.classList.contains("white-theme");
};

const applyExistingTheme = (nextTheme) => {
  if (window.__orytingoTheme && typeof window.__orytingoTheme.applyTheme === "function") {
    window.__orytingoTheme.applyTheme(nextTheme, true);
    return;
  }

  const isDark = nextTheme === "dark";
  document.documentElement.classList.toggle("white-theme", !isDark);
  try {
    localStorage.setItem("orytingo_theme", nextTheme);
  } catch (e) {
    /* Ignore storage errors in restricted browsing modes */
  }
};

const resolveOriginAndBounds = (triggerEl) => {
  const root = document.documentElement;
  const vv = window.visualViewport;
  const vw = Math.max(window.innerWidth || 0, root.clientWidth || 0, (vv && vv.width) || 0, 320);
  const vh = Math.max(window.innerHeight || 0, root.clientHeight || 0, (vv && vv.height) || 0, 480);

  let cx = vw - 36;
  let cy = 30;

  if (triggerEl && typeof triggerEl.getBoundingClientRect === "function") {
    const rect = triggerEl.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      cx = rect.left + rect.width / 2;
      cy = rect.top + rect.height / 2;
    }
  }

  const farthestCornerDistance = Math.hypot(
    Math.max(cx, vw - cx),
    Math.max(cy, vh - cy)
  );

  return { cx, cy, farthestCornerDistance };
};

export function buildInkKeyframes(cx, cy, farthestCornerDistance) {
  const minSafeEndRadius = (farthestCornerDistance * 1.18) / 0.9;
  const endRadius = Math.max(minSafeEndRadius, (farthestCornerDistance * 1.2) / 0.9);

  const seed3 = Math.random() * Math.PI * 2;
  const seed5 = Math.random() * Math.PI * 2;
  const seed9 = Math.random() * Math.PI * 2;

  const angleCos = new Array(POINT_COUNT);
  const angleSin = new Array(POINT_COUNT);
  const angles = new Array(POINT_COUNT);

  for (let p = 0; p < POINT_COUNT; p++) {
    const theta = (p / POINT_COUNT) * Math.PI * 2;
    angles[p] = theta;
    angleCos[p] = Math.cos(theta);
    angleSin[p] = Math.sin(theta);
  }

  const keyframes = new Array(FRAME_COUNT);

  for (let frame = 0; frame < FRAME_COUNT; frame++) {
    const t = frame / (FRAME_COUNT - 1);
    const eased = easeOutFluid(t);
    const R = INITIAL_RADIUS_PX + (endRadius - INITIAL_RADIUS_PX) * eased;
    const amp = AMP_EARLY - (AMP_EARLY - AMP_LATE) * eased;

    const phase3 = seed3 + t * 3.1;
    const phase5 = seed5 - t * 4.2;
    const phase9 = seed9 + t * 5.6;

    const points = new Array(POINT_COUNT);
    for (let p = 0; p < POINT_COUNT; p++) {
      const a = angles[p];
      const noise =
        0.5 * Math.sin(3 * a + phase3) +
        0.32 * Math.sin(5 * a + phase5) +
        0.18 * Math.sin(9 * a + phase9);

      const radius = Math.max(2, R * (1 + amp * noise));
      const x = cx + angleCos[p] * radius;
      const y = cy + angleSin[p] * radius;
      points[p] = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    }

    keyframes[frame] = { clipPath: `polygon(${points.join(", ")})` };
  }

  return keyframes;
}

const setButtonBusy = (button, busy) => {
  if (!button) return;
  if (busy) {
    button.setAttribute("aria-busy", "true");
    if (button.style) {
      button.style.pointerEvents = "none";
    }
  } else {
    button.removeAttribute("aria-busy");
    if (button.style && typeof button.style.removeProperty === "function") {
      button.style.removeProperty("pointer-events");
    } else if (button.style) {
      button.style.pointerEvents = "";
    }
  }
};

export async function toggleThemeInk(triggerOrEvent) {
  if (isAnimating) return;

  const triggerEl =
    triggerOrEvent && triggerOrEvent.currentTarget
      ? triggerOrEvent.currentTarget
      : triggerOrEvent && typeof triggerOrEvent.getBoundingClientRect === "function"
        ? triggerOrEvent
        : document.getElementById("themeToggle");

  const nextTheme = getCurrentIsDark() ? "light" : "dark";

  if (typeof document.startViewTransition !== "function") {
    applyExistingTheme(nextTheme);
    try {
      if (document.body && typeof document.body.animate === "function") {
        document.body.animate([{ opacity: 0.9 }, { opacity: 1 }], {
          duration: 160,
          easing: "ease-out"
        });
      }
    } catch (e) {
      /* Ignore fallback animation failure; theme already switched */
    }
    return;
  }

  isAnimating = true;
  setButtonBusy(triggerEl, true);

  let applied = false;
  const commitTheme = () => {
    if (!applied) {
      applied = true;
      applyExistingTheme(nextTheme);
    }
  };

  try {
    const { cx, cy, farthestCornerDistance } = resolveOriginAndBounds(triggerEl);
    const keyframes = buildInkKeyframes(cx, cy, farthestCornerDistance);

    const vt = document.startViewTransition(() => {
      commitTheme();
    });

    await vt.ready;

    let anim = null;
    try {
      anim = document.documentElement.animate(keyframes, {
        duration: DURATION_MS,
        easing: "linear",
        fill: "forwards",
        pseudoElement: "::view-transition-new(root)"
      });
    } catch (e) {
      /* View Transition snapshot still resolves even if pseudo-element animate() fails */
    }

    const waiters = [vt.finished];
    if (anim && anim.finished && typeof anim.finished.then === "function") {
      waiters.push(anim.finished.catch(() => {}));
    }
    await Promise.all(waiters);
  } catch (e) {
    commitTheme();
  } finally {
    isAnimating = false;
    setButtonBusy(triggerEl, false);
  }
}

export function initInkToggle(targetSelector = "#themeToggle") {
  if (typeof document === "undefined") return null;

  const button =
    typeof targetSelector === "string"
      ? document.querySelector(targetSelector)
      : targetSelector;

  if (button && button.dataset && button.dataset.inkBound !== "true") {
    button.dataset.inkBound = "true";
    button.addEventListener("click", toggleThemeInk);
  }

  if (window.__orytingoTheme) {
    window.__orytingoTheme.toggleTheme = () => toggleThemeInk(button);
  }

  return button;
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initInkToggle());
  } else {
    initInkToggle();
  }
}
