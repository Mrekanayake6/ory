/* ============================================================
   ORYTINGO — Liquid Glass Ink-Drop View Transition Module
   Renders a refractive Liquid Glass droplet at bottom-center with
   live morphing optics and smoothly switches Night / Light Mode
   across all browsers (with WebKit-safe fallback for Safari/iOS).
============================================================ */
(() => {
  "use strict";

  const DURATION_MS = 1400;
  const FRAME_COUNT = 48;
  const POINT_COUNT = 80;
  const INITIAL_RADIUS_PX = 9;
  const AMP_EARLY = 0.36;
  const AMP_LATE = 0.14;

  const PUDDLE_POINTS = 36;
  const CAUSTIC_POINTS = 14;
  const IDLE_FRAME_MS = 16;

  const SESSION_KEY = "orytingo_theme_session";
  const LEGACY_STORAGE_KEY = "orytingo_theme";

  let isAnimating = false;
  let idleRafId = 0;

  const easeOutFluid = (t) => 1 - Math.pow(1 - t, 2.75);

  const isSafariOrWebKit = () => {
    if (typeof document !== "undefined" && document.documentElement.classList.contains("is-webkit-safari")) {
      return true;
    }
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    const isSafariUA = /^((?!chrome|android|crios|fxios|edgios).)*safari/i.test(ua);
    const isIOSDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return isSafariUA || isIOSDevice;
  };

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch (e) {
      /* Ignore storage errors in restricted browsing modes */
    }

    try {
      const hour = new Date().getHours();
      const timeTheme = hour >= 18 || hour < 6 ? "dark" : "light";
      if (nextTheme === timeTheme) {
        sessionStorage.removeItem(SESSION_KEY);
      } else {
        sessionStorage.setItem(SESSION_KEY, `${nextTheme}|${timeTheme}`);
      }
    } catch (e) {
      /* Ignore storage errors in restricted browsing modes */
    }
  };

  const resolveOriginAndBounds = (triggerEl) => {
    const root = document.documentElement;
    const vv = window.visualViewport;
    const vw = Math.max(window.innerWidth || 0, root.clientWidth || 0, (vv && vv.width) || 0, 320);
    const vh = Math.max(window.innerHeight || 0, root.clientHeight || 0, (vv && vv.height) || 0, 480);

    let cx = vw / 2;
    let cy = vh - 54;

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

    return { cx, cy, farthestCornerDistance, vw, vh };
  };

  function buildInkKeyframes(cx, cy, farthestCornerDistance) {
    const minSafeEndRadius = (farthestCornerDistance * 1.18) / (1 - AMP_LATE);
    const endRadius = Math.max(minSafeEndRadius, (farthestCornerDistance * 1.22) / (1 - AMP_LATE));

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

      const phase3 = seed3 + t * 4.4;
      const phase5 = seed5 - t * 5.8;
      const phase9 = seed9 + t * 7.2;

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

  const catmullRomClosed = (pts) => {
    const n = pts.length;
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];

      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return `${d} Z`;
  };

  const toPercentPolygon = (pts) =>
    `polygon(${pts.map((pt) => `${pt.x.toFixed(1)}% ${pt.y.toFixed(1)}%`).join(", ")})`;

  const openHighlightPath = (pts, indices, cx, cy, pullFactor) => {
    const mapped = indices.map((idx) => {
      const pt = pts[(idx % pts.length + pts.length) % pts.length];
      return {
        x: pt.x + (cx - pt.x) * pullFactor,
        y: pt.y + (cy - pt.y) * pullFactor
      };
    });
    let d = `M ${mapped[0].x.toFixed(1)} ${mapped[0].y.toFixed(1)}`;
    for (let i = 1; i < mapped.length; i++) {
      const prev = mapped[i - 1];
      const curr = mapped[i];
      const midX = ((prev.x + curr.x) / 2).toFixed(1);
      const midY = ((prev.y + curr.y) / 2).toFixed(1);
      d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${midX} ${midY}`;
    }
    const last = mapped[mapped.length - 1];
    return `${d} L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  };

  const startIdleLiquidLoop = (button) => {
    if (!button || typeof button.querySelector !== "function") return;
    if (typeof window.requestAnimationFrame !== "function") return;

    const glassLens = button.querySelector(".ink-glass-lens");
    const halo = button.querySelector(".ink-puddle-halo");
    const rim = button.querySelector(".ink-puddle-rim");
    const core = button.querySelector(".ink-puddle-core");
    const caustic = button.querySelector(".ink-puddle-caustic");
    const sheenA = button.querySelector(".ink-puddle-sheen-a");
    const sheenB = button.querySelector(".ink-puddle-sheen-b");

    if (!core || !halo || !rim) return;

    const lut = new Array(PUDDLE_POINTS);
    for (let i = 0; i < PUDDLE_POINTS; i++) {
      const a = (i / PUDDLE_POINTS) * Math.PI * 2;
      lut[i] = {
        a,
        cos: Math.cos(a),
        sin: Math.sin(a),
        baseLobe:
          0.135 * Math.sin(3 * a - 0.65) +
          0.095 * Math.cos(4 * a + 0.9) +
          0.065 * Math.sin(2 * a + 0.45)
      };
    }

    const causticLut = new Array(CAUSTIC_POINTS);
    for (let i = 0; i < CAUSTIC_POINTS; i++) {
      const a = (i / CAUSTIC_POINTS) * Math.PI * 2;
      causticLut[i] = { a, cos: Math.cos(a), sin: Math.sin(a) };
    }

    let targetEnergy = 1;
    let energy = 1;
    let phaseClock = 0;
    let lastTimestamp = 0;
    let lastDraw = 0;

    button.addEventListener("pointerenter", () => {
      targetEnergy = 1.45;
    });
    button.addEventListener("pointerleave", () => {
      targetEnergy = 1;
    });
    button.addEventListener("pointerdown", () => {
      targetEnergy = 1.75;
    });
    button.addEventListener("pointerup", () => {
      targetEnergy = 1;
    });
    button.addEventListener("pointercancel", () => {
      targetEnergy = 1;
    });

    const computePoints = (cx, cy, baseR, timeSec, ampScale, phaseOffset, topBleedBoost) => {
      const pts = new Array(PUDDLE_POINTS);
      for (let i = 0; i < PUDDLE_POINTS; i++) {
        const item = lut[i];
        const a = item.a;
        const liveWave =
          (0.128 * Math.sin(3 * a + timeSec * 2.15 + phaseOffset) +
            0.092 * Math.cos(4 * a - timeSec * 1.65 + phaseOffset * 0.85) +
            0.066 * Math.sin(5 * a + timeSec * 2.75 - phaseOffset) +
            0.044 * Math.cos(2 * a + timeSec * 1.35 + phaseOffset * 0.5) +
            0.026 * Math.sin(7 * a - timeSec * 3.3)) *
          ampScale;
        const topStretch = topBleedBoost > 0 ? topBleedBoost * Math.max(0, -item.sin) : 0;
        const r = baseR * (1 + item.baseLobe * 0.85 + liveWave + topStretch);
        pts[i] = {
          x: cx + item.cos * r,
          y: cy + item.sin * r
        };
      }
      return pts;
    };

    const buildCausticPts = (timeSec) => {
      const cx = 54 + 4.4 * Math.cos(timeSec * 1.65);
      const cy = 60 + 3.4 * Math.sin(timeSec * 1.45);
      const pts = new Array(CAUSTIC_POINTS);
      for (let i = 0; i < CAUSTIC_POINTS; i++) {
        const item = causticLut[i];
        const rx = 12 * (1 + 0.22 * Math.sin(2 * item.a + timeSec * 2.3));
        const ry = 7.8 * (1 + 0.24 * Math.cos(3 * item.a - timeSec * 1.85));
        pts[i] = {
          x: cx + item.cos * rx,
          y: cy + item.sin * ry
        };
      }
      return pts;
    };

    const tick = (now) => {
      idleRafId = window.requestAnimationFrame(tick);

      if (
        isAnimating ||
        (typeof document.visibilityState === "string" && document.visibilityState === "hidden")
      ) {
        lastTimestamp = now;
        return;
      }

      if (now - lastDraw < IDLE_FRAME_MS) return;
      const dt = lastTimestamp ? Math.min(0.08, Math.max(0.008, (now - lastTimestamp) * 0.001)) : 0.016;
      lastTimestamp = now;
      lastDraw = now;

      energy += (targetEnergy - energy) * 0.14;
      phaseClock += dt * (1.1 + (energy - 1) * 0.72);
      const ampScale = 1.0 + (energy - 1) * 0.48;

      const driftX = 50 + 2.2 * Math.sin(phaseClock * 1.35);
      const driftY = 50.5 + 2.0 * Math.cos(phaseClock * 1.15);

      const corePts = computePoints(driftX, driftY, 27.5, phaseClock, ampScale, 0, 0);
      const corePath = catmullRomClosed(corePts);
      const haloPts = computePoints(driftX - 1.5, driftY - 3.0, 32.5, phaseClock * 0.94, ampScale * 1.1, 0.75, 0.18);

      core.setAttribute("d", corePath);
      rim.setAttribute("d", corePath);
      halo.setAttribute("d", catmullRomClosed(haloPts));

      if (glassLens && glassLens.style) {
        glassLens.style.clipPath = toPercentPolygon(corePts);
        glassLens.style.webkitClipPath = glassLens.style.clipPath;
      }

      if (caustic) {
        caustic.setAttribute("d", catmullRomClosed(buildCausticPts(phaseClock)));
      }

      const pullPulse = 0.22 + 0.04 * Math.sin(phaseClock * 2.1);
      if (sheenA) {
        sheenA.setAttribute("d", openHighlightPath(corePts, [17, 19, 21, 24], driftX - 3, driftY - 3, pullPulse));
      }
      if (sheenB) {
        sheenB.setAttribute("d", openHighlightPath(corePts, [6, 9, 12], driftX, driftY, pullPulse));
      }
    };

    window.cancelAnimationFrame(idleRafId);
    idleRafId = window.requestAnimationFrame(tick);
  };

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

  const runFluidInkCurtain = (triggerEl, nextTheme, commitTheme) => {
    if (
      prefersReducedMotion() ||
      !document.body ||
      typeof document.createElementNS !== "function" ||
      typeof window.requestAnimationFrame !== "function"
    ) {
      commitTheme();
      void document.documentElement.offsetHeight;
      return Promise.resolve();
    }

    const SVG_NS = "http://www.w3.org/2000/svg";
    const EXPAND_MS = 640;
    const DISSOLVE_MS = 420;
    const CURTAIN_POINTS = 48;

    const { cx, cy, farthestCornerDistance, vw, vh } = resolveOriginAndBounds(triggerEl);
    const endRadius = Math.max(
      (farthestCornerDistance * 1.2) / (1 - AMP_LATE),
      (farthestCornerDistance * 1.25) / (1 - AMP_LATE)
    );

    const seed3 = Math.random() * Math.PI * 2;
    const seed5 = Math.random() * Math.PI * 2;
    const seed9 = Math.random() * Math.PI * 2;
    const trig = new Array(CURTAIN_POINTS);
    for (let p = 0; p < CURTAIN_POINTS; p++) {
      const a = (p / CURTAIN_POINTS) * Math.PI * 2;
      trig[p] = { a, cos: Math.cos(a), sin: Math.sin(a) };
    }

    const isDarkTarget = nextTheme === "dark";
    const fillColor = isDarkTarget ? "#08090b" : "#ffffff";
    const strokeColor = isDarkTarget ? "rgba(255, 129, 62, 0.55)" : "rgba(255, 129, 62, 0.45)";

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.style.cssText = [
      "position:fixed",
      "inset:0",
      "width:100%",
      "height:100%",
      "pointer-events:none",
      "z-index:9999",
      "opacity:1",
      "will-change:opacity"
    ].join(";");

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("fill", fillColor);
    path.setAttribute("stroke", strokeColor);
    path.setAttribute("stroke-width", "2.5");
    svg.appendChild(path);
    document.body.appendChild(svg);

    return new Promise((resolve) => {
      let done = false;
      let rafId = 0;
      let safetyTimer = 0;
      let t0 = null;

      const finishAll = () => {
        if (done) return;
        done = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        if (safetyTimer) window.clearTimeout(safetyTimer);
        commitTheme();
        if (svg.parentNode) {
          svg.parentNode.removeChild(svg);
        }
        resolve();
      };

      safetyTimer = window.setTimeout(finishAll, EXPAND_MS + DISSOLVE_MS + 450);

      const startDissolve = () => {
        if (done) return;
        path.setAttribute("stroke", "none");
        path.setAttribute("d", `M -24 -24 H ${vw + 24} V ${vh + 24} H -24 Z`);

        commitTheme();
        void document.documentElement.offsetHeight;

        window.requestAnimationFrame(() => {
          if (done) return;
          if (typeof svg.animate === "function") {
            const fade = svg.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: DISSOLVE_MS,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "forwards"
            });
            fade.onfinish = finishAll;
            fade.oncancel = finishAll;
          } else {
            svg.style.transition = `opacity ${DISSOLVE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
            void svg.getBoundingClientRect();
            svg.style.opacity = "0";
            window.setTimeout(finishAll, DISSOLVE_MS + 40);
          }
        });
      };

      const step = (now) => {
        if (done) return;
        const currentNow = typeof now === "number" ? now : Date.now();
        if (t0 === null) t0 = currentNow;
        const t = Math.min(1, Math.max(0, (currentNow - t0) / EXPAND_MS));
        const eased = easeOutFluid(t);
        const R = INITIAL_RADIUS_PX + (endRadius - INITIAL_RADIUS_PX) * eased;
        const amp = AMP_EARLY - (AMP_EARLY - AMP_LATE) * eased;

        const phase3 = seed3 + t * 4.4;
        const phase5 = seed5 - t * 5.8;
        const phase9 = seed9 + t * 7.2;

        const pts = new Array(CURTAIN_POINTS);
        for (let p = 0; p < CURTAIN_POINTS; p++) {
          const item = trig[p];
          const noise =
            0.5 * Math.sin(3 * item.a + phase3) +
            0.32 * Math.sin(5 * item.a + phase5) +
            0.18 * Math.sin(9 * item.a + phase9);
          const radius = Math.max(2, R * (1 + amp * noise));
          pts[p] = {
            x: cx + item.cos * radius,
            y: cy + item.sin * radius
          };
        }

        path.setAttribute("d", catmullRomClosed(pts));

        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          startDissolve();
        }
      };

      rafId = window.requestAnimationFrame(step);
    });
  };

  async function toggleThemeInk(triggerOrEvent) {
    if (isAnimating) return;

    const triggerEl =
      triggerOrEvent && triggerOrEvent.currentTarget
        ? triggerOrEvent.currentTarget
        : triggerOrEvent && typeof triggerOrEvent.getBoundingClientRect === "function"
          ? triggerOrEvent
          : document.getElementById("themeToggle");

    const nextTheme = getCurrentIsDark() ? "light" : "dark";
    const useViewTransition =
      typeof document.startViewTransition === "function" &&
      !isSafariOrWebKit() &&
      !prefersReducedMotion();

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
      if (!useViewTransition) {
        await runFluidInkCurtain(triggerEl, nextTheme, commitTheme);
        return;
      }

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

  function initInkToggle(targetSelector = "#themeToggle") {
    if (typeof document === "undefined") return null;

    const button =
      typeof targetSelector === "string"
        ? document.querySelector(targetSelector)
        : targetSelector;

    if (button && button.dataset && button.dataset.inkBound !== "true") {
      button.dataset.inkBound = "true";
      button.addEventListener("click", toggleThemeInk);
      startIdleLiquidLoop(button);
    }

    if (window.__orytingoTheme) {
      window.__orytingoTheme.toggleTheme = () => toggleThemeInk(button);
    }

    return button;
  }

  window.__orytingoThemeInk = {
    buildInkKeyframes,
    toggleThemeInk,
    initInkToggle
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => initInkToggle());
    } else {
      initInkToggle();
    }
  }
})();
