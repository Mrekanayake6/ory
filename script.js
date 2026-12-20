/* ============================================================
   ORYTINGO — site scripts
   (loaded with `defer` after document parsing)
============================================================ */

(() => {
  const ua = navigator.userAgent || "";
  if (/^((?!chrome|android).)*safari/i.test(ua) || /iPad|iPhone|iPod/.test(ua)) {
    document.documentElement.classList.add("is-webkit-safari");
  }
})();

(() => {
  const loader = document.getElementById("pageLoader");
  if (!loader || loader.dataset.loaderInitialized === "true") return;

  loader.dataset.loaderInitialized = "true";
  const root = document.documentElement;
  const fallbackTimer = root.dataset.pageLoaderFallback
    ? Number(root.dataset.pageLoaderFallback)
    : null;

  if (root.dataset.pageLoaderExpired === "true") {
    if (fallbackTimer !== null) clearTimeout(fallbackTimer);
    delete root.dataset.pageLoaderFallback;
    root.classList.remove("page-loading");
    loader.remove();
    return;
  }

  const trackFill = document.getElementById("loaderTrackFill");
  const percentEl = document.getElementById("loaderPercent");
  const statusEl = document.getElementById("loaderStatusText");

  let displayPercent = 0;
  let targetPercent = 28;
  let domReady = document.readyState === "interactive" || document.readyState === "complete";
  let fontsReady = !document.fonts;
  let windowLoaded = document.readyState === "complete";
  let isFinished = false;
  let rafId = null;

  const statusSteps = [
    { threshold: 0, text: "INITIALIZING SYSTEM" },
    { threshold: 35, text: "SCANNING RESOURCES" },
    { threshold: 75, text: "CALIBRATING INTERFACE" },
    { threshold: 100, text: "SYSTEMS READY" }
  ];

  const updateUI = (pct) => {
    const clamped = Math.min(100, Math.max(0, pct));
    const rounded = Math.floor(clamped);
    if (trackFill) {
      const scale = (clamped / 100).toFixed(4);
      trackFill.style.webkitTransform = `scaleX(${scale})`;
      trackFill.style.transform = `scaleX(${scale})`;
    }
    if (percentEl) percentEl.textContent = `${rounded < 10 ? "0" : ""}${rounded}%`;

    if (statusEl) {
      for (let i = statusSteps.length - 1; i >= 0; i--) {
        if (rounded >= statusSteps[i].threshold) {
          if (statusEl.textContent !== statusSteps[i].text) {
            statusEl.textContent = statusSteps[i].text;
          }
          break;
        }
      }
    }
  };

  const finishLoader = (immediate = false) => {
    if (isFinished) return;
    isFinished = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (fallbackTimer !== null) clearTimeout(fallbackTimer);
    delete root.dataset.pageLoaderFallback;

    updateUI(100);

    if (immediate) {
      root.classList.remove("page-loading");
      loader.remove();
      return;
    }

    window.setTimeout(() => {
      loader.classList.add("is-hiding");
      root.classList.remove("page-loading");

      let cleaned = false;
      const cleanUp = () => {
        if (cleaned) return;
        cleaned = true;
        loader.remove();
      };

      loader.addEventListener("transitionend", (event) => {
        if (event.target === loader) cleanUp();
      }, { once: true });
      window.setTimeout(cleanUp, 440);
    }, 120);
  };

  // Tie radar target progress to real document, font, and resource readiness
  const recomputeTarget = () => {
    if (windowLoaded) targetPercent = 100;
    else if (domReady && fontsReady) targetPercent = 88;
    else if (domReady) targetPercent = 66;
    else targetPercent = 34;
  };

  if (!domReady) {
    document.addEventListener("DOMContentLoaded", () => {
      domReady = true;
      recomputeTarget();
    }, { once: true });
  }

  if (!fontsReady && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fontsReady = true;
      recomputeTarget();
    }).catch(() => {
      fontsReady = true;
      recomputeTarget();
    });
  }

  if (!windowLoaded) {
    window.addEventListener("load", () => {
      domReady = true;
      fontsReady = true;
      windowLoaded = true;
      recomputeTarget();
    }, { once: true });
  }

  recomputeTarget();

  const startTime = performance.now();
  let lastFrameTime = startTime;
  const minDuration = 1950; // Allows black screen -> radar rings -> full 360° sweep & all 5 blips on fast mobile loads
  const maxTimeout = 4200;  // Failsafe ceiling so visitors on slow connections are never stuck

  const tick = (now) => {
    const elapsed = now - startTime;
    const dt = Math.min(50, Math.max(1, now - lastFrameTime));
    lastFrameTime = now;
    const minRatio = Math.min(1, elapsed / minDuration);

    // Gate progress smoothly until both minimum sequence showcase and load state align
    const gatedTarget = windowLoaded
      ? Math.max(displayPercent, minRatio < 1 ? minRatio * 96 : 100)
      : Math.min(targetPercent, Math.max(18, minRatio * targetPercent + 10));

    displayPercent += (gatedTarget - displayPercent) * (1 - Math.exp(-dt * 0.009));

    if ((windowLoaded && elapsed >= minDuration && displayPercent >= 99.2) || elapsed >= maxTimeout) {
      finishLoader(false);
      return;
    }

    updateUI(displayPercent);
    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) finishLoader(true);
  }, { once: true });
})();

(() => {

  /* =========================
     Footer Year
  ========================= */
  const year = document.getElementById("year");
  if (year) {
    year.textContent = new Date().getFullYear();
  }


  /* ============================================================
     Mobile Navigation: Bottom Dock & Slide-Up Sheet (DartCodes Style)
  ============================================================ */
  const mobileDockMore = document.getElementById("mobileDockMore");
  const mobileSheet = document.getElementById("mobileSheet");
  const mobileSheetBackdrop = document.getElementById("mobileSheetBackdrop");
  const mobileSheetClose = document.getElementById("mobileSheetClose");
  const mobileSheetBody = document.querySelector(".mobile-sheet-body");

  // Legacy fallback handles (if present)
  const hamburger = document.getElementById("hamburger");
  const mobileMenu = document.getElementById("mobileMenu");
  const navBarEl = document.getElementById("navBar");
  const navBackdrop = document.getElementById("navBackdrop");

  let setSheetOpen = null;

  if (mobileSheet && mobileSheetBackdrop) {
    setSheetOpen = (isOpen) => {
      mobileSheet.classList.toggle("open", isOpen);
      mobileSheetBackdrop.classList.toggle("open", isOpen);
      document.body.classList.toggle("mobile-sheet-open", isOpen);

      if (mobileDockMore) {
        mobileDockMore.setAttribute("aria-expanded", String(isOpen));
      }

      // Reset any drag offset
      mobileSheet.style.transform = "";
    };

    if (mobileDockMore) {
      mobileDockMore.addEventListener("click", (event) => {
        event.stopPropagation();
        const isOpen = !mobileSheet.classList.contains("open");
        setSheetOpen(isOpen);
      });
    }

    if (mobileSheetClose) {
      mobileSheetClose.addEventListener("click", () => setSheetOpen(false));
    }

    mobileSheetBackdrop.addEventListener("click", () => setSheetOpen(false));

    // Close on Escape key
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mobileSheet.classList.contains("open")) {
        setSheetOpen(false);
        if (mobileDockMore) mobileDockMore.focus();
      }
    });

    // Auto-close on resize to desktop (> 1024px)
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1024 && mobileSheet.classList.contains("open")) {
        setSheetOpen(false);
      }
    }, { passive: true });

    // Native touch drag-to-dismiss gesture on bottom sheet
    let touchStartY = 0;
    let touchCurrentY = 0;
    let isDraggingSheet = false;

    mobileSheet.addEventListener("touchstart", (e) => {
      // ONLY allow drag gesture when sheet is actually open
      if (!mobileSheet.classList.contains("open")) return;
      if (e.touches.length !== 1) return;
      const scrollTop = mobileSheetBody ? mobileSheetBody.scrollTop : 0;
      if (scrollTop <= 0) {
        touchStartY = e.touches[0].clientY;
        touchCurrentY = touchStartY;
        isDraggingSheet = true;
      }
    }, { passive: true });

    mobileSheet.addEventListener("touchmove", (e) => {
      if (!mobileSheet.classList.contains("open")) return;
      if (!isDraggingSheet || e.touches.length !== 1) return;
      touchCurrentY = e.touches[0].clientY;
      const diffY = touchCurrentY - touchStartY;
      if (diffY > 0) {
        mobileSheet.style.transform = `translateY(${diffY}px)`;
      }
    }, { passive: true });

    mobileSheet.addEventListener("touchend", () => {
      if (!isDraggingSheet) return;
      isDraggingSheet = false;
      if (!mobileSheet.classList.contains("open")) return;
      const diffY = touchCurrentY - touchStartY;
      if (diffY > 80) {
        setSheetOpen(false);
      } else {
        mobileSheet.style.transform = "";
      }
    }, { passive: true });

    // Smooth navigation for links inside the sheet
    mobileSheet.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", (event) => {
        const href = link.getAttribute("href");
        setSheetOpen(false);

        if (!href) return;

        // If in-page anchor
        if (href.startsWith("#") && href.length > 1) {
          const target = document.querySelector(href);
          if (target) {
            event.preventDefault();
            window.setTimeout(() => {
              target.scrollIntoView({ behavior: "smooth", block: "start" });
              history.pushState(null, "", href);
            }, 180);
          }
        }
      });
    });
  }

  // Support legacy hamburger / mobile-menu if still in DOM
  if (hamburger && mobileMenu) {
    const setLegacyMenuState = (isOpen) => {
      mobileMenu.classList.toggle("open", isOpen);
      hamburger.classList.toggle("open", isOpen);
      hamburger.setAttribute("aria-expanded", String(isOpen));
      if (navBarEl) navBarEl.classList.toggle("menu-open", isOpen);
      if (navBackdrop) navBackdrop.classList.toggle("active", isOpen);
      document.body.classList.toggle("mobile-menu-active", isOpen);
    };

    hamburger.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = !mobileMenu.classList.contains("open");
      setLegacyMenuState(isOpen);
    });

    if (navBackdrop) {
      navBackdrop.addEventListener("click", () => setLegacyMenuState(false));
    }

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setLegacyMenuState(false));
    });
  }

  // Smooth scroll for dock items as well
  document.querySelectorAll(".mobile-dock-item").forEach((link) => {
    if (link.tagName === "A") {
      link.addEventListener("click", (event) => {
        const href = link.getAttribute("href");
        if (href && href.startsWith("#") && href.length > 1) {
          const target = document.querySelector(href);
          if (target) {
            event.preventDefault();
            target.scrollIntoView({ behavior: "smooth", block: "start" });
            history.pushState(null, "", href);
          }
        }
      });
    }
  });


  /* ============================================================
     Dynamic Active Page Highlighting for Mobile Navigation (DartCodes Style)
     Active state is bound to the current page (no scroll-based shifting).
  ============================================================ */
  let setActiveMobileNav = null;

  const initMobileActiveNav = () => {
    const dockItems = Array.from(document.querySelectorAll(".mobile-dock-item[data-dock]"));
    const sheetItems = Array.from(document.querySelectorAll(".mobile-sheet-item[data-nav]"));
    const legacyLinks = Array.from(document.querySelectorAll(".mobile-menu a[data-nav]"));

    if (!dockItems.length && !sheetItems.length && !legacyLinks.length) return;

    setActiveMobileNav = (navKey) => {
      if (!navKey) return;

      // 1. Highlight sheet links (exact match: home, software, network, service, about, contact)
      sheetItems.forEach((link) => {
        const isMatch = link.dataset.nav === navKey;
        link.classList.toggle("active", isMatch);
        if (isMatch) {
          link.setAttribute("aria-current", "page");
        } else {
          link.removeAttribute("aria-current");
        }
      });

      // 2. Highlight dock items (home, software, network, service; or 'more' if about/contact)
      let targetDockKey = navKey;
      if (navKey === "about" || navKey === "contact") {
        targetDockKey = "more";
      }

      dockItems.forEach((item) => {
        const isMatch = item.dataset.dock === targetDockKey;
        item.classList.toggle("active", isMatch);
        if (isMatch) {
          item.setAttribute("aria-current", "page");
        } else {
          item.removeAttribute("aria-current");
        }
      });

      // 3. Legacy mobile menu fallback
      legacyLinks.forEach((link) => {
        const isMatch = link.dataset.nav === navKey;
        link.classList.toggle("active", isMatch);
      });
    };

    const getActiveFromUrl = () => {
      const pathname = (window.location.pathname || "").toLowerCase();

      // Standalone page paths
      if (pathname.includes("software.html") || pathname.endsWith("/software")) {
        return "software";
      }
      if (pathname.includes("network.html") || pathname.endsWith("/network")) {
        return "network";
      }
      if (pathname.includes("about.html") || pathname.endsWith("/about")) {
        return "about";
      }
      if (pathname.includes("contact.html") || pathname.endsWith("/contact")) {
        return "contact";
      }
      if (pathname.includes("service.html") || pathname.endsWith("/service")) {
        return "service";
      }

      // Default for index.html / root / homepage
      return "home";
    };

    // Set initial active state strictly based on the current page
    setActiveMobileNav(getActiveFromUrl());
  };

  // Initialize mobile active nav
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMobileActiveNav);
  } else {
    initMobileActiveNav();
  }


  /* =========================
     Navbar Scroll
  ========================= */
  const navBar = document.getElementById("navBar");

  if (navBar) {
    let navTicking = false;

    const updateNavbar = () => {
      navBar.classList.toggle("scrolled", window.scrollY > 12);
      navTicking = false;
    };

    window.addEventListener("scroll", () => {
      if (!navTicking) {
        requestAnimationFrame(updateNavbar);
        navTicking = true;
      }
    }, { passive: true });

    /* Page may already be scrolled on load (e.g. refresh mid-page) */
    updateNavbar();
  }


  /* =========================
     Scroll Reveal Animation
  ========================= */
  const revealTargets = new Set();
  const addRevealGroup = (selector, stagger = false) => {
    const siblingIndexes = new Map();

    document.querySelectorAll(selector).forEach((element) => {
      if (revealTargets.has(element)) return;

      revealTargets.add(element);
      element.classList.add("reveal-item");

      if (stagger) {
        const parent = element.parentElement;
        const siblingIndex = siblingIndexes.get(parent) || 0;
        siblingIndexes.set(parent, siblingIndex + 1);
        element.style.setProperty("--reveal-delay", `${Math.min(siblingIndex, 4) * 45}ms`);
      }
    });
  };

  addRevealGroup(
    ".section-head [class*='eyebrow'], .section-head h2, .section-head p, " +
    ".about-copy [class*='eyebrow'], .about-copy h2, .about-copy p, " +
    ".cta-inner [class*='eyebrow'], .cta-inner h2, .cta-inner p, .cta-actions",
    false
  );
  addRevealGroup(".pillar-card, .why-card, .service-card, .about-vm-card, .timeline li, .tech-badges > span", true);
  addRevealGroup(".modern-tech-marquee, .about-visual, .ot-carousel");
  addRevealGroup(
    ".software-service-card, .project-card, .package-card, .benefit-card, " +
    ".software-process-grid > div, .software-tech-grid > div, " +
    ".business-automation .industry-marquee, .network-service-card, " +
    ".network-process-grid > div, .worker-card",
    true
  );

  const animationTargets = new Set(document.querySelectorAll(".hero, .modern-tech-marquee"));
  const animationObserverTargets = new Set([...revealTargets, ...animationTargets]);

  if ("IntersectionObserver" in window && animationObserverTargets.size) {
    const animationObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const { target, isIntersecting } = entry;

          if (revealTargets.has(target)) {
            target.classList.toggle("is-revealed", isIntersecting);
          }

          if (animationTargets.has(target)) {
            target.classList.toggle("animation-visible", isIntersecting);
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: "30px 0px -30px 0px"
      }
    );

    animationObserverTargets.forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        if (revealTargets.has(element)) element.classList.add("is-revealed");
        if (animationTargets.has(element)) element.classList.add("animation-visible");
      }
      animationObserver.observe(element);
    });
    document.documentElement.classList.add("scroll-reveal-enabled");
    document.documentElement.classList.add("animation-visibility-ready");
  }

  const marqueeTracks = document.querySelectorAll(".tech-marquee-track");
  const updateMarqueeDuration = (track) => {
    const distance = track.scrollWidth / 2;
    if (distance > 0) {
      track.style.setProperty("--marquee-duration", `${distance / 32}s`);
    }
  };

  marqueeTracks.forEach(updateMarqueeDuration);

  if ("ResizeObserver" in window && marqueeTracks.length) {
    const marqueeResizeObserver = new ResizeObserver((entries) => {
      entries.forEach((entry) => updateMarqueeDuration(entry.target));
    });
    marqueeTracks.forEach((track) => marqueeResizeObserver.observe(track));
  }

})();




/* ============================================================
   ORYTINGO — DYNAMIC DAY STATUS GREETING (Header Nav)
   Visitor-local timezone day status greeting with smooth fade transition
============================================================ */
(() => {
  const greetingEls = document.querySelectorAll(".nav-greeting, #navGreeting, .hero-greeting, #heroGreeting");
  const greetingTextEls = document.querySelectorAll(".nav-greeting-text, #navGreetingText, .hero-greeting-text, #heroGreetingText");
  const greetingIconEls = document.querySelectorAll(".nav-greeting-icon");
  if (!greetingEls.length) return;

  const GREETING_ICONS = {
    "GOOD MORNING": '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>',
    "GOOD AFTERNOON": '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>',
    "GOOD EVENING": '<path d="M17 18a5 5 0 0 0-10 0M12 2v4M4.22 10.22l2.83 2.83M1 18h22M19.78 10.22l-2.83 2.83"></path>',
    "GOOD NIGHT": '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>'
  };

  let currentGreetingText = "";
  let fadeTimeout = null;

  // Resolve visitor's detected timezone using Intl API (never hardcoded)
  const getVisitorTimeZone = () => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch (e) {
      return undefined;
    }
  };

  // Calculate greeting for a given Date object or simulated hour/minute
  const calculateGreetingData = (dateObj, overrideHour) => {
    const now = dateObj || new Date();
    const timeZone = getVisitorTimeZone();

    let hour = typeof overrideHour === "number" ? overrideHour : now.getHours();

    // If using current date and timezone is available, extract local hour via Intl
    if (typeof overrideHour !== "number" && timeZone) {
      try {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone,
          hour: "numeric",
          hour12: false
        }).formatToParts(now);

        for (const part of parts) {
          if (part.type === "hour") hour = parseInt(part.value, 10);
        }
      } catch (e) {
        hour = now.getHours();
      }
    }

    // Normalize hour into 0-23 range (handles midnight transition where 24 -> 0)
    hour = ((hour % 24) + 24) % 24;

    // Greeting Schedule:
    // 05:00–11:59 → GOOD MORNING
    // 12:00–16:59 → GOOD AFTERNOON
    // 17:00–20:59 → GOOD EVENING
    // 21:00–04:59 → GOOD NIGHT
    let greeting = "GOOD NIGHT";
    if (hour >= 5 && hour < 12) {
      greeting = "GOOD MORNING";
    } else if (hour >= 12 && hour < 17) {
      greeting = "GOOD AFTERNOON";
    } else if (hour >= 17 && hour < 21) {
      greeting = "GOOD EVENING";
    } else {
      greeting = "GOOD NIGHT";
    }

    return { greeting, timeZone, hour };
  };

  const applyGreetingContent = (greeting) => {
    greetingTextEls.forEach((el) => { el.textContent = greeting; });
    const iconSvg = GREETING_ICONS[greeting] || GREETING_ICONS["GOOD MORNING"];
    greetingIconEls.forEach((el) => { el.innerHTML = iconSvg; });
  };

  const updateGreeting = (isInitial = false, overrideHour) => {
    const { greeting } = calculateGreetingData(undefined, overrideHour);

    if (isInitial || !currentGreetingText) {
      currentGreetingText = greeting;
      applyGreetingContent(greeting);
      greetingEls.forEach((el) => { el.classList.remove("fade-out"); });
      return;
    }

    // If greeting category changed, execute subtle fade transition
    if (greeting !== currentGreetingText) {
      if (fadeTimeout) clearTimeout(fadeTimeout);
      greetingEls.forEach((el) => { el.classList.add("fade-out"); });
      fadeTimeout = setTimeout(() => {
        applyGreetingContent(greeting);
        currentGreetingText = greeting;
        greetingEls.forEach((el) => { el.classList.remove("fade-out"); });
      }, 300);
    }
  };

  // 1. Initial calculation on page load
  updateGreeting(true);

  // 2. Check periodically for period shifts (every 60s)
  setInterval(() => updateGreeting(false), 60000);

  // 3. Recalculate immediately when browser tab becomes active
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      updateGreeting(false);
    }
  });

  // 4. Recalculate on window focus (e.g. returning to browser window)
  window.addEventListener("focus", () => {
    updateGreeting(false);
  });

  // 5. Test helper exposed for QA / automated verification
  window.__testHeroGreeting = (hour, minute = 0) => {
    updateGreeting(false, hour);
    return calculateGreetingData(undefined, hour);
  };
})();




/* ============================================================
   ORYTINGO — TEAM CAROUSEL
   Auto-play + Manual Controls + Swipe
============================================================ */
(() => {
  const root = document.querySelector("[data-ot-carousel]");
  if (!root || root.dataset.otInitialized === "true") return;

  root.dataset.otInitialized = "true";

  const TEAM = [
    {
      name: "Lakshan Ekanayake",
      role: "Founder & Software Engineer",
      bio: "Leads ORYTINGO's engineering direction and develops practical software solutions designed around real business needs.",
      image: "2025_01_23_19_59_IMG_1027.JPG",
      focus: "50% 22%",
      social: {
        linkedin: "https://www.linkedin.com/in/lakshan-ekanayake-164909296/",
        github: "https://github.com/Mrekanayake6",
        facebook: "https://www.facebook.com/OryTingo"
      }
    },
    {
      name: "Adhithya Kumarasinhe",
      role: "Software Engineer",
      bio: "Builds modern web applications, scalable backend systems, and clean digital architectures tailored for growing businesses.",
      image: "adi.jpeg",
      focus: "50% 22%",
      social: {
        linkedin: "",
        github: "",
        facebook: ""
      }
    },
    {
      name: "Avishka Wijekoon",
      role: "Software Engineer",
      bio: "Builds reliable software solutions with a focus on clean development, practical problem solving, and maintainable systems.",
      image: "IMG_3650.JPG.jpeg",
      focus: "50% 22%",
      social: {
        linkedin: "",
        github: "",
        facebook: "https://www.facebook.com/OryTingo"
      }
    },
    {
      name: "Hasitha Sudasinghe",
      role: "Software Engineer",
      bio: "Specializes in full-stack web development, dynamic user interfaces, and maintainable software engineering.",
      image: "hasitha.jpeg",
      focus: "50% 22%",
      social: {
        linkedin: "",
        github: "",
        facebook: ""
      }
    },

    {
      name: "Isuru Sandaruwan",
      role: "Networking Engineer",
      bio: "Designs and supports reliable business networks, helping organizations stay connected, secure, and ready to grow.",
      image: "isuru.jpeg",
      focus: "50% 22%",
      social: {
        linkedin: "",
        github: "",
        facebook: ""
      }
    }
  ];

  /* ELEMENTS */
  const media = root.querySelector("[data-ot-media]");
  const bodies = root.querySelector("[data-ot-bodies]");
  const progress = root.querySelector("[data-ot-progress]");
  const previousButton = root.querySelector("[data-ot-prev]");
  const nextButton = root.querySelector("[data-ot-next]");

  if (!media || !bodies || !progress || !previousButton || !nextButton) {
    root.dataset.otInitialized = "false";
    return;
  }

  const total = TEAM.length;
  if (!total) return;

  let currentIndex = 0;
  let isAnimating = false;
  let carouselVisible = true;
  let queuedStep = 0;

  /* AUTO-PLAY SETTINGS */
  const AUTO_PLAY_DELAY = 6000;
  const ANIMATION_DURATION = 760;

  let autoPlayTimer = null;
  let animationTimer = null;
  let pausedByHover = false;
  let pausedByFocus = false;
  let touchStartX = null;
  let touchStartY = null;

  /* HELPERS */
  const padNumber = (number) => String(number).padStart(2, "0");

  const getInitials = (name) =>
    name
      .trim()
      .split(/\s+/)
      .map((word) => word.charAt(0))
      .slice(0, 2)
      .join("")
      .toUpperCase();

  const createElement = (tag, className, text = "") => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  /* SOCIAL MEDIA ICONS */
  const SOCIAL_PLATFORMS = [
    {
      key: "linkedin",
      label: "LinkedIn",
      viewBox: "0 0 24 24",
      path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.35V9h3.414v1.561h.049c.476-.9 1.637-1.85 3.37-1.85 3.601 0 4.266 2.37 4.266 5.455v6.286ZM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124ZM7.119 20.452H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z"
    },
    {
      key: "github",
      label: "GitHub",
      viewBox: "0 0 24 24",
      path: "M12 .9a11.1 11.1 0 0 0-3.51 21.63c.555.102.758-.24.758-.533v-2.08c-3.085.671-3.736-1.31-3.736-1.31-.505-1.284-1.233-1.626-1.233-1.626-1.007-.688.076-.674.076-.674 1.113.078 1.699 1.143 1.699 1.143.99 1.696 2.597 1.206 3.23.922.1-.718.388-1.207.705-1.484-2.462-.28-5.05-1.231-5.05-5.482 0-1.211.434-2.201 1.143-2.977-.115-.281-.495-1.41.108-2.94 0 0 .932-.298 3.053 1.137a10.6 10.6 0 0 1 5.556 0c2.12-1.435 3.05-1.137 3.05-1.137.605 1.53.225 2.659.11 2.94.712.776 1.14 1.766 1.14 2.977 0 4.262-2.592 5.198-5.062 5.472.398.344.752 1.02.752 2.056v3.063c0 .296.2.64.765.532A11.1 11.1 0 0 0 12 .9Z"
    },
    {
      key: "facebook",
      label: "Facebook",
      viewBox: "0 0 24 24",
      path: "M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073c0 6.023 4.388 11.019 10.125 11.927v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.97h-1.513c-1.49 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.092 24 18.096 24 12.073Z"
    }
  ];

  /* Returns the social-links container, or null when the member has no valid links */
  function createSocialLinks(member) {
    const socialContainer = createElement("div", "ot-carousel__social");
    socialContainer.setAttribute("aria-label", `${member.name} social media links`);

    SOCIAL_PLATFORMS.forEach((platform) => {
      const url = member.social?.[platform.key];
      if (typeof url !== "string" || !url.trim()) return;

      let parsedURL;
      try {
        parsedURL = new URL(url, window.location.href);
      } catch {
        return;
      }

      if (parsedURL.protocol !== "https:" && parsedURL.protocol !== "http:") return;

      const link = createElement("a", `ot-carousel__social-link ot-carousel__social-link--${platform.key}`);
      link.href = parsedURL.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", `${member.name} on ${platform.label}`);
      link.setAttribute("title", platform.label);

      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", platform.viewBox);
      svg.setAttribute("width", "18");
      svg.setAttribute("height", "18");
      svg.setAttribute("fill", "currentColor");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", platform.path);

      svg.appendChild(path);
      link.appendChild(svg);
      socialContainer.appendChild(link);
    });

    /* No valid links: do not render an empty container (it would add dead space) */
    return socialContainer.children.length ? socialContainer : null;
  }

  /* CREATE TEAM IMAGES */
  const photoImages = [];

  TEAM.forEach((member, index) => {
    const figure = createElement("figure", "ot-carousel__photo");
    const image = new Image();

    image.alt = `${member.name}, ${member.role} at ORYTINGO Networks & Software Solutions`;
    image.decoding = "async";
    image.loading = "lazy";
    image.draggable = false;
    image.style.objectPosition = member.focus || "50% 25%";


    image.addEventListener("error", () => {
      figure.classList.add("is-missing");
    });

    const fallback = createElement("span", "ot-carousel__fallback", getInitials(member.name));
    fallback.setAttribute("aria-hidden", "true");

    figure.append(image, fallback);
    media.appendChild(figure);
    photoImages.push(image);
  });

  /* CREATE TEAM MEMBER CONTENT + SOCIAL LINKS */
  TEAM.forEach((member, index) => {
    const article = createElement("article", "ot-carousel__body");
    article.setAttribute("aria-label", `Team member ${index + 1} of ${total}`);

    const count = createElement("p", "ot-carousel__count");
    const current = createElement("strong", "", padNumber(index + 1));
    count.append(current, document.createTextNode(` / ${padNumber(total)}`));

    const role = createElement("p", "ot-carousel__role", member.role);
    const name = createElement("h3", "ot-carousel__name", member.name);
    const bio = createElement("p", "ot-carousel__bio", member.bio);
    const socialLinks = createSocialLinks(member);

    article.append(count, role, name, bio);
    if (socialLinks) article.append(socialLinks);
    bodies.appendChild(article);
  });

  /* CREATE PROGRESS INDICATORS */
  TEAM.forEach(() => {
    const tick = createElement("span");
    progress.appendChild(tick);
  });

  const photos = [...media.querySelectorAll(".ot-carousel__photo")];
  const bodySlides = [...bodies.querySelectorAll(".ot-carousel__body")];
  const progressTicks = [...progress.querySelectorAll("span")];

  const loadPhoto = (index) => {
    const img = photoImages[index];
    if (img && !img.hasAttribute("src") && TEAM[index]) {
      img.src = TEAM[index].image;
    }
  };

  const preloadAllPhotos = () => {
    photoImages.forEach((img, i) => loadPhoto(i));
  };

  if ("IntersectionObserver" in window) {
    const photoObserver = new IntersectionObserver(
      (entries, obs) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadPhoto(0);
          loadPhoto(1);
          if ("requestIdleCallback" in window) {
            requestIdleCallback(() => preloadAllPhotos(), { timeout: 2500 });
          } else {
            setTimeout(preloadAllPhotos, 1200);
          }
          obs.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );
    photoObserver.observe(root);
  } else {
    preloadAllPhotos();
  }

  /* INITIAL STATE */
  photos.forEach((photo, index) => {
    photo.classList.toggle("is-active", index === 0);
  });

  bodySlides.forEach((body, index) => {
    if (index === 0) {
      body.classList.add("is-active");
      body.removeAttribute("aria-hidden");
    } else {
      body.setAttribute("aria-hidden", "true");
    }
  });

  progressTicks.forEach((tick, index) => {
    tick.classList.toggle("is-active", index === 0);
  });

  /* CHANGE MEMBER */
  function showMember(nextIndex, direction = "next") {
    loadPhoto((nextIndex + total) % total);
    loadPhoto((nextIndex + 1 + total) % total);
    if (isAnimating) {
      queuedStep += direction === "prev" ? -1 : 1;
      return;
    }

    nextIndex = (nextIndex + total) % total;
    if (nextIndex === currentIndex) return;

    isAnimating = true;
    root.dataset.direction = direction;

    const oldIndex = currentIndex;

    /* Old content */
    bodySlides[oldIndex].classList.remove("is-active");
    bodySlides[oldIndex].classList.add("is-leaving");
    bodySlides[oldIndex].setAttribute("aria-hidden", "true");
    photos[oldIndex].classList.remove("is-active");
    progressTicks[oldIndex].classList.remove("is-active");

    /* New content */
    currentIndex = nextIndex;
    bodySlides[currentIndex].classList.remove("is-leaving");
    bodySlides[currentIndex].classList.add("is-active");
    bodySlides[currentIndex].removeAttribute("aria-hidden");
    photos[currentIndex].classList.add("is-active");
    progressTicks[currentIndex].classList.add("is-active");

    /* Finish animation */
    clearTimeout(animationTimer);
    animationTimer = window.setTimeout(() => {
      bodySlides[oldIndex].classList.remove("is-leaving");
      isAnimating = false;

      if (queuedStep !== 0) {
        const step = queuedStep;
        queuedStep = 0;
        showMember(currentIndex + step, step < 0 ? "prev" : "next");
      }
    }, ANIMATION_DURATION);
  }

  /* NEXT / PREVIOUS */
  function nextMember() {
    showMember(currentIndex + 1, "next");
  }

  function previousMember() {
    showMember(currentIndex - 1, "prev");
  }

  /* AUTO-PLAY */
  function startAutoPlay() {
    clearTimeout(autoPlayTimer);
    if (document.hidden || !carouselVisible || pausedByHover || pausedByFocus) return;

    autoPlayTimer = window.setTimeout(() => {
      if (!document.hidden && carouselVisible && !pausedByHover && !pausedByFocus) {
        nextMember();
      }
      startAutoPlay();
    }, AUTO_PLAY_DELAY);
  }

  function resetAutoPlay() {
    startAutoPlay();
  }

  if ("IntersectionObserver" in window) {
    const rect = root.getBoundingClientRect();
    const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
    const visibleWidth = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
    carouselVisible = rect.width > 0 && rect.height > 0 &&
      (visibleHeight * visibleWidth) / (rect.width * rect.height) >= 0.1;

    const carouselObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
          if (visible === carouselVisible) return;

          carouselVisible = visible;
          if (visible) {
            startAutoPlay();
          } else {
            clearTimeout(autoPlayTimer);
          }
        });
      },
      { threshold: 0.1 }
    );
    carouselObserver.observe(root);
  }

  /* BUTTON EVENTS */
  nextButton.addEventListener("click", () => {
    nextMember();
    resetAutoPlay();
  });

  previousButton.addEventListener("click", () => {
    previousMember();
    resetAutoPlay();
  });

  /* KEYBOARD NAVIGATION
     Arrow keys only act while the carousel is hovered or has focus,
     so normal page keyboard behaviour is untouched everywhere else. */
  document.addEventListener("keydown", (event) => {
    if (!pausedByHover && !pausedByFocus) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;

    if (event.key === "ArrowRight") {
      nextMember();
      resetAutoPlay();
    }
    if (event.key === "ArrowLeft") {
      previousMember();
      resetAutoPlay();
    }
  });

  /* Pause autoplay for mouse hover; touch input is handled by the swipe listeners. */
  root.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    pausedByHover = true;
    clearTimeout(autoPlayTimer);
  });

  root.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    pausedByHover = false;
    startAutoPlay();
  });

  /* FOCUS PAUSE */
  root.addEventListener("focusin", () => {
    pausedByFocus = true;
    clearTimeout(autoPlayTimer);
  });

  root.addEventListener("focusout", (event) => {
    if (!root.contains(event.relatedTarget)) {
      pausedByFocus = false;
      startAutoPlay();
    }
  });

  /* TAB VISIBILITY */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(autoPlayTimer);
    } else {
      startAutoPlay();
    }
  });

  /* TOUCH SWIPE */
  root.addEventListener("touchstart", (event) => {
    if (!event.touches.length) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
    clearTimeout(autoPlayTimer);
  }, { passive: true });

  root.addEventListener("touchend", (event) => {
    if (touchStartX === null || !event.changedTouches.length) return;

    const endX = event.changedTouches[0].clientX;
    const endY = event.changedTouches[0].clientY;

    const deltaX = endX - touchStartX;
    const deltaY = endY - touchStartY;

    touchStartX = null;
    touchStartY = null;

    if (Math.abs(deltaX) <= Math.abs(deltaY) || Math.abs(deltaX) < 50) {
      startAutoPlay();
      return;
    }

    if (deltaX < 0) {
      nextMember();
    } else {
      previousMember();
    }
    resetAutoPlay();
  }, { passive: true });

  /* Touch interrupted (e.g. system gesture): resume auto-play instead of stalling */
  root.addEventListener("touchcancel", () => {
    touchStartX = null;
    touchStartY = null;
    startAutoPlay();
  }, { passive: true });

  /* START AUTO-PLAY */
  startAutoPlay();
})();

/* ============================================================
   [NEW ANIMATION / අලුතින් එක් කළ කොටස]
   Top-edge Robot Mascot Scroll Animation Logic
   (පිටුව scroll කරද්දී Robot Mascot එක smoothව දුවන JavaScript කොටස)
============================================================ */
(() => {
  const layer = document.getElementById('mascot');
  if (!layer) return;

  const svg = document.getElementById('mascot-trail');
  const base = document.getElementById('m-base');
  const glow = document.getElementById('m-glow');
  const robot = document.getElementById('robot');
  if (!svg || !base || !glow || !robot) return;

  const flip = robot.querySelector('.flip');
  const tilt = robot.querySelector('.tilt');
  const NS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;
  const CFG = { step: 8, idleMs: 140, particles: 10, tail: 4.5 };

  const dots = Array.from({ length: CFG.particles }, () => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('class', 'dot');
    svg.appendChild(c);
    return c;
  });

  let vw = 0, Wr = 0, Hr = 0, amp = 0, baseY = 0, wl = 0, x0 = 0, x1 = 0, lens = [], total = 0, maxScroll = 0;
  let cur = 0, dir = 1, lastY = 0, lastScroll = 0, lastSpawn = 0, di = 0, raf = 0, prevT = 0, running = false;
  let hasRevealed = false;

  const calcMax = () => Math.max(0, root.scrollHeight - root.clientHeight);
  const readY = () => Math.min(Math.max(window.pageYOffset || root.scrollTop || 0, 0), maxScroll);
  const yAt = (x) => baseY - amp * Math.sin(((x - x0) / wl) * Math.PI * 2);
  const slopeAt = (x) => -amp * Math.cos(((x - x0) / wl) * Math.PI * 2) * (Math.PI * 2 / wl);
  const targetX = () => x0 + (maxScroll ? readY() / maxScroll : 0) * (x1 - x0);

  /* [LOADER FIX] පිටුව සම්පූර්ණයෙන්ම load වී loader එක අයින් වූ පසු පමණක් robot පෙන්වීම */
  function revealMascot() {
    if (hasRevealed) return;
    if (root.classList.contains('page-loading')) {
      const observer = new MutationObserver(() => {
        if (!root.classList.contains('page-loading')) {
          observer.disconnect();
          hasRevealed = true;
          setTimeout(() => layer.classList.add('ready'), 180);
        }
      });
      observer.observe(root, { attributes: true, attributeFilter: ['class'] });

      window.addEventListener('load', () => {
        setTimeout(() => {
          if (!hasRevealed) {
            hasRevealed = true;
            layer.classList.add('ready');
          }
        }, 300);
      }, { once: true });
    } else {
      hasRevealed = true;
      setTimeout(() => layer.classList.add('ready'), 100);
    }
  }

  function build() {
    vw = layer.clientWidth || window.innerWidth;
    Wr = robot.offsetWidth || 26;
    Hr = robot.offsetHeight || 29;
    maxScroll = calcMax();

    const isSmall = vw < 640;
    // Mobile smooth wave amplitude & tail scaling
    amp = isSmall ? Math.max(1.4, Wr * 0.075) : Math.max(2, Wr * 0.1);
    CFG.tail = isSmall ? 3.5 : 4.5;
    CFG.idleMs = isSmall ? 180 : 140;

    baseY = Hr * 0.96 + amp + 1;
    layer.style.height = Math.ceil(baseY + amp + 3) + 'px';
    x0 = Wr * 0.6 + 4;
    x1 = Math.max(x0 + 40, vw - Wr * 0.6 - 4);
    wl = Math.max(140, (x1 - x0) / 2.2);

    let d = '', acc = 0, px, py;
    lens = [];
    for (let x = x0; ; x += CFG.step) {
      const xx = Math.min(x, x1), y = yAt(xx);
      if (px !== undefined) acc += Math.hypot(xx - px, y - py);
      d += (d ? 'L' : 'M') + xx.toFixed(1) + ' ' + y.toFixed(1);
      lens.push(acc);
      px = xx;
      py = y;
      if (xx >= x1) break;
    }
    total = acc;
    base.setAttribute('d', d);
    glow.setAttribute('d', d);
    lastY = readY();
    cur = targetX();
    render(true);

    revealMascot();
  }

  function sync() {
    if (!lens.length || layer.clientWidth !== vw || robot.offsetWidth !== Wr) return build();
    maxScroll = calcMax();
    if (!running) {
      cur = targetX();
      render(true);
    }
  }

  function spawn(x, y, now) {
    const minSpawnInterval = (vw < 640) ? 120 : 70;
    if (!dots.length || now - lastSpawn < minSpawnInterval) return;
    lastSpawn = now;
    const c = dots[di++ % dots.length];
    c.setAttribute('cx', x - dir * Wr * 0.3);
    c.setAttribute('cy', y - 1);
    c.setAttribute('r', 0.9 + Math.random() * 1.1);
    c.animate([
      { opacity: 0.85, transform: 'translate3d(0,0,0)' },
      { opacity: 0, transform: `translate3d(${-dir * (7 + Math.random() * 8)}px,${-Math.random() * 6}px,0)` }
    ], { duration: 550, easing: 'ease-out' });
  }

  function render(force) {
    const y = yAt(cur);
    robot.style.transform = `translate3d(${(cur - Wr / 2).toFixed(1)}px,${(y - Hr * 0.96).toFixed(1)}px,0)`;
    if (flip) flip.style.setProperty('--face', dir);
    if (tilt) tilt.style.transform = `rotate(${(Math.atan(slopeAt(cur)) * 57.3).toFixed(1)}deg)`;
    const i = Math.min(lens.length - 1, Math.max(0, Math.round((cur - x0) / CFG.step)));
    const l = lens[i] || 0, t = Wr * CFG.tail;
    const start = dir > 0 ? Math.max(0, l - t) : l;
    const len = dir > 0 ? l - start : Math.min(t, total - l);
    glow.style.strokeDasharray = `0 ${start} ${len} ${total + 10}`;
    if (!force && running) spawn(cur, y, performance.now());
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - prevT) / 1000 || 0.016);
    prevT = t;
    const target = targetX();

    // Mobile butter-smooth lerp rate
    const lerpSpeed = vw < 640 ? 11 : 13.5;
    cur += (target - cur) * (1 - Math.exp(-dt * lerpSpeed));
    if (Math.abs(target - cur) < 0.15) cur = target;

    const isSmall = vw < 640;
    const idleThreshold = isSmall ? 260 : 160;
    const minDiff = isSmall ? 0.1 : 0.35;
    const moving = isTouching || (t - lastScroll < idleThreshold) || (Math.abs(target - cur) > minDiff);

    if (moving !== running) {
      running = moving;
      robot.classList.toggle('run', running);
      layer.classList.toggle('run', running);
    }
    render();
    raf = (running || cur !== target) ? requestAnimationFrame(frame) : 0;
  }

  const wake = () => {
    if (!raf) {
      prevT = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  let isTouching = false;
  window.addEventListener('touchstart', () => {
    isTouching = true;
    lastScroll = performance.now();
    wake();
  }, { passive: true });

  window.addEventListener('touchmove', () => {
    isTouching = true;
    lastScroll = performance.now();
    wake();
  }, { passive: true });

  window.addEventListener('touchend', () => {
    isTouching = false;
    lastScroll = performance.now();
    wake();
  }, { passive: true });

  window.addEventListener('scroll', () => {
    const y = readY(), dy = y - lastY;
    lastScroll = performance.now();
    if (Math.abs(dy) >= 0.4) {
      dir = dy > 0 ? 1 : -1;
      lastY = y;
    }
    wake();
  }, { passive: true });

  let rz = 0;
  const onResize = () => {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => {
      sync();
      wake();
    });
  };

  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);
  window.addEventListener('pageshow', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 250));
  if (window.visualViewport) visualViewport.addEventListener('resize', onResize);
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(document.body);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
/* ============ /MASCOT JS ============ */

/* =========================================================
   [NEW ANIMATION / අලුතින් එක් කළ කොටස]
   ORYTINGO – Robot Train Engine & Railway Road Scrollbar Logic
   (පිටුවේ දකුණු පසින් Scroll කරද්දී රෝද කැරකෙමින් දුම් දමමින් දිවෙන Robot Train Engine Scrollbar එක)
   ========================================================= */
(function () {
  'use strict';

  if (window.__otRobotBus) return;
  window.__otRobotBus = true;

  var SVG = '' +
    '<svg class="rbs-svg" viewBox="0 0 32 60" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
    '<defs>' +
      '<linearGradient id="rbs-body" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#3c424c"/><stop offset="0.45" stop-color="#1b1e24"/><stop offset="1" stop-color="#0a0c0f"/>' +
      '</linearGradient>' +
      '<linearGradient id="rbs-boiler" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#555d6b"/><stop offset="0.5" stop-color="#242830"/><stop offset="1" stop-color="#0e1014"/>' +
      '</linearGradient>' +
      '<linearGradient id="rbs-glass" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#24384d"/><stop offset="1" stop-color="#070c12"/>' +
      '</linearGradient>' +
      '<radialGradient id="rbs-glowg" cx="0.5" cy="0.5" r="0.5">' +
        '<stop offset="0" class="rbs-stop-accent" stop-opacity="0.6"/>' +
        '<stop offset="1" class="rbs-stop-accent" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<linearGradient id="rbs-beamg" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#fff0d4" stop-opacity="0.95"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/>' +
      '</linearGradient>' +
      '<radialGradient id="rbs-rim" cx="0.5" cy="0.5" r="0.5">' +
        '<stop offset="0" stop-color="#67707e"/><stop offset="0.8" stop-color="#282d35"/><stop offset="1" stop-color="#ff813e"/>' +
      '</radialGradient>' +
    '</defs>' +
    '<g transform="translate(32 0) rotate(90)">' +
      /* Ambient track/engine glow */
      '<ellipse class="rbs-glow" cx="30" cy="16" rx="30" ry="16" fill="url(#rbs-glowg)"/>' +
      /* Powerful locomotive headlight beam */
      '<path class="rbs-beam" d="M53 14 L68 9 L68 19 Z" fill="url(#rbs-beamg)"/>' +
      /* Steam puffs from chimney */
      '<ellipse class="rbs-steam rbs-steam-1" cx="44" cy="1" rx="2.4" ry="1.6" fill="#fff"/>' +
      '<ellipse class="rbs-steam rbs-steam-2" cx="42" cy="-2.5" rx="3.5" ry="2" fill="#fff"/>' +
      /* Chimney / Smokestack */
      '<rect x="42" y="3.2" width="4.8" height="4.5" rx="0.8" fill="#1b1e24" stroke="#444a54" stroke-width="0.5"/>' +
      '<ellipse cx="44.4" cy="3.2" rx="3.2" ry="1" class="rbs-accent"/>' +
      /* Brass steam dome / whistle */
      '<path d="M26 4.5 Q28 2.5 30 4.5 L30 7.5 L26 7.5 Z" fill="var(--rbs-accent)" opacity="0.85"/>' +
      /* Cab roof curved overhang */
      '<rect x="3" y="2.5" width="16" height="2" rx="1" fill="#20242b" stroke="var(--rbs-accent)" stroke-width="0.5"/>' +
      /* Engineer Cab (driver cabin) */
      '<rect x="4" y="4" width="14" height="20" rx="3" fill="url(#rbs-body)" stroke="#444a54" stroke-width="0.5"/>' +
      /* Cab window with Robot driver face */
      '<rect x="6" y="6.5" width="9.5" height="7.5" rx="1.8" fill="url(#rbs-glass)"/>' +
      '<circle class="rbs-accent rbs-eye" cx="8.8" cy="9.8" r="1.15"/>' +
      '<circle class="rbs-accent rbs-eye" cx="12.8" cy="9.8" r="1.15"/>' +
      '<path d="M8.5 12 Q10.8 13.5 13 12" fill="none" stroke-width="0.7" stroke-linecap="round" class="rbs-accent-line"/>' +
      /* Cylindrical Locomotive Boiler Body */
      '<rect x="17" y="6.8" width="33" height="17.2" rx="3" fill="url(#rbs-boiler)" stroke="#444a54" stroke-width="0.5"/>' +
      /* Brass / orange boiler bands */
      '<line x1="26" y1="6.8" x2="26" y2="24" stroke="var(--rbs-accent)" stroke-width="0.8" opacity="0.75"/>' +
      '<line x1="36" y1="6.8" x2="36" y2="24" stroke="var(--rbs-accent)" stroke-width="0.8" opacity="0.75"/>' +
      '<line x1="46" y1="6.8" x2="46" y2="24" stroke="var(--rbs-accent)" stroke-width="0.8" opacity="0.75"/>' +
      /* Running board / chassis base */
      '<rect x="2" y="22" width="52" height="3" fill="#0d0f13" rx="1"/>' +
      '<circle class="rbs-light" cx="21" cy="23.5" r="0.8"/>' +
      '<circle class="rbs-light rbs-l2" cx="31" cy="23.5" r="0.8"/>' +
      '<circle class="rbs-light rbs-l3" cx="41" cy="23.5" r="0.8"/>' +
      /* Cowcatcher / Front Pilot wedge */
      '<polygon points="50,15 57,18.5 57,25 50,25" fill="#14181f" stroke="var(--rbs-accent)" stroke-width="0.6"/>' +
      '<line x1="51.5" y1="18" x2="56" y2="23" stroke="var(--rbs-accent)" stroke-width="0.5"/>' +
      '<line x1="51.5" y1="21" x2="54" y2="24" stroke="var(--rbs-accent)" stroke-width="0.5"/>' +
      /* Big Cyclops Train Lantern Headlight */
      '<rect x="49.5" y="10.5" width="3" height="6.5" rx="1.2" fill="#1b1e24" stroke="var(--rbs-accent)" stroke-width="0.6"/>' +
      '<circle cx="51" cy="13.7" r="2.2" fill="#fff2de"/>' +
      /* Wheel arch cutouts */
      '<circle cx="14" cy="25.5" r="5.6" fill="#050608"/>' +
      '<circle cx="28" cy="25.5" r="5.6" fill="#050608"/>' +
      '<circle cx="42" cy="25.5" r="5.6" fill="#050608"/>' +
      /* 3 rotating train wheels with spokes and steel rims */
      wheel('rbs-wheel', 14, 25.5) +
      wheel('rbs-wheel', 28, 25.5) +
      wheel('rbs-wheel', 42, 25.5) +
      /* Connecting / Side Coupling Rod across all 3 driving wheels */
      '<line class="rbs-rod" x1="14" y1="25.5" x2="42" y2="25.5" stroke="var(--rbs-accent)" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="14" cy="25.5" r="1.1" fill="#ffe2bd"/>' +
      '<circle cx="28" cy="25.5" r="1.1" fill="#ffe2bd"/>' +
      '<circle cx="42" cy="25.5" r="1.1" fill="#ffe2bd"/>' +
    '</g>' +
    '</svg>';

  function wheel(cls, cx, cy) {
    return '<g class="' + cls + '" data-cx="' + cx + '" data-cy="' + cy + '">' +
      /* Outer train wheel flange */
      '<circle cx="' + cx + '" cy="' + cy + '" r="5.2" fill="#0f1115" stroke="#3d4450" stroke-width="0.5"/>' +
      /* Inner steel tyre / rim */
      '<circle cx="' + cx + '" cy="' + cy + '" r="4.2" fill="url(#rbs-rim)"/>' +
      /* Train wheel spokes */
      '<path d="M' + cx + ' ' + (cy - 3.8) + 'V' + (cy + 3.8) + 'M' + (cx - 3.8) + ' ' + cy + 'H' + (cx + 3.8) +
        'M' + (cx - 2.6) + ' ' + (cy - 2.6) + 'L' + (cx + 2.6) + ' ' + (cy + 2.6) +
        'M' + (cx - 2.6) + ' ' + (cy + 2.6) + 'L' + (cx + 2.6) + ' ' + (cy - 2.6) +
        '" stroke="var(--rbs-accent)" stroke-width="0.6" stroke-linecap="round" class="rbs-accent-line" fill="none"/>' +
      /* Axle pin */
      '<circle cx="' + cx + '" cy="' + cy + '" r="1.1" fill="#0a0b0d"/>' +
    '</g>';
  }

  function init() {
    var doc = document.documentElement;
    var body = document.body;
    if (!body || document.querySelector('.rbs-rail')) return;

    var rail = document.createElement('div');
    rail.className = 'rbs-rail rbs--hidden';
    rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML =
      '<div class="rbs-lane">' +
        '<div class="rbs-track"><div class="rbs-fill"></div></div>' +
        '<div class="rbs-hit"></div>' +
        '<div class="rbs-bus">' + SVG + '</div>' +
      '</div>';
    body.appendChild(rail);

    var lane = rail.querySelector('.rbs-lane');
    var track = rail.querySelector('.rbs-track');
    var fill = rail.querySelector('.rbs-fill');
    var hit = rail.querySelector('.rbs-hit');
    var bus = rail.querySelector('.rbs-bus');
    var wheels = rail.querySelectorAll('.rbs-wheel');
    var wheelsList = [];
    for (var wi = 0; wi < wheels.length; wi++) {
      wheelsList.push({
        el: wheels[wi],
        cx: wheels[wi].getAttribute('data-cx'),
        cy: wheels[wi].getAttribute('data-cy')
      });
    }

    var maxScroll = 0, laneH = 0, busH = 0, travel = 0, wheelPx = 4.6;
    var cur = 0, target = 0, curY = 0, prevY = 0;
    var raf = 0, lastT = 0, facingUp = false, moving = false, dragging = false;
    var idleTimer = null;

    function setMoving(val) {
      if (val) {
        if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
        if (!moving) {
          moving = true;
          rail.classList.add('rbs--moving');
        }
      } else if (moving && !idleTimer) {
        idleTimer = setTimeout(function () {
          moving = false;
          rail.classList.remove('rbs--moving');
          idleTimer = null;
        }, 900);
      }
    }

    function scroller() {
      var se = document.scrollingElement || doc;
      if (se.scrollHeight - se.clientHeight <= 1 && body.scrollHeight - body.clientHeight > 1) {
        var oy = window.getComputedStyle(body).overflowY;
        if (oy === 'auto' || oy === 'scroll') return body;
      }
      return se;
    }
    function getTop() {
      var s = scroller();
      return s === body ? body.scrollTop : (window.pageYOffset || s.scrollTop || 0);
    }
    function setTop(top) {
      var s = scroller();
      if (s === body) { body.scrollTop = top; return; }
      try { window.scrollTo({ top: top, left: 0, behavior: 'instant' }); }
      catch (err) { window.scrollTo(0, top); }
    }

    function measure() {
      var s = scroller();
      var viewH = s === body ? body.clientHeight : (doc.clientHeight || window.innerHeight);
      maxScroll = Math.max(0, s.scrollHeight - viewH);
      laneH = lane.clientHeight;
      busH = bus.getBoundingClientRect().height;
      travel = Math.max(0, laneH - busH);
      wheelPx = (bus.getBoundingClientRect().width / 32) * 4.6;
      rail.classList.toggle('rbs--hidden', maxScroll <= 1);
      readTarget();
    }

    function readTarget() {
      target = maxScroll > 0 ? Math.min(1, Math.max(0, getTop() / maxScroll)) : 0;
    }

    function schedule() {
      if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); }
    }

    function frame(t) {
      raf = 0;
      readTarget();
      var dt = lastT ? Math.min(50, t - lastT) : 16;
      lastT = t;

      var diffPx = (target - cur) * travel;
      if (dragging) {
        cur = target;
      } else if (Math.abs(diffPx) < 0.15) {
        cur = target;
      } else {
        cur += (target - cur) * (1 - Math.exp(-dt / 70));
      }

      curY = cur * travel;
      bus.style.transform = 'translate3d(0,' + curY.toFixed(2) + 'px,0)';

      /* Railway Track loads/grows dynamically along with the train (no pre-drawn track below train) */
      var trackH = travel > 0 ? Math.min(laneH, curY + busH * 0.5) : 0;
      track.style.height = trackH.toFixed(1) + 'px';

      var deg = (curY / wheelPx) * 57.29578;
      var a = (facingUp ? -deg : deg).toFixed(2);
      for (var i = 0; i < wheelsList.length; i++) {
        var w = wheelsList[i];
        w.el.setAttribute('transform', 'rotate(' + a + ' ' + w.cx + ' ' + w.cy + ')');
      }

      var dy = curY - prevY;
      if (dy > 0.3 && facingUp) { facingUp = false; rail.classList.remove('rbs--up'); }
      else if (dy < -0.3 && !facingUp) { facingUp = true; rail.classList.add('rbs--up'); }
      prevY = curY;

      var isMoving = Math.abs(dy) > 0.05 || Math.abs(target - cur) * travel > 0.15 || dragging;
      if (isMoving) setMoving(true);
      else setMoving(false);

      if (cur !== target || dragging || isMoving) schedule();
    }

    function onScroll(e) {
      var t = e.target;
      if (t === document || t === body || t === doc) {
        setMoving(true);
        schedule();
      }
    }
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('scroll', function () { setMoving(true); schedule(); }, { passive: true });
    window.addEventListener('touchstart', function () { setMoving(true); schedule(); }, { passive: true });
    window.addEventListener('touchmove', function () { setMoving(true); schedule(); }, { passive: true });
    window.addEventListener('touchend', function () { setMoving(false); schedule(); }, { passive: true });

    function onResize() { measure(); schedule(); }
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    window.addEventListener('load', onResize);
    if (window.visualViewport) visualViewport.addEventListener('resize', onResize, { passive: true });
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(onResize);
      ro.observe(doc); ro.observe(body); ro.observe(lane);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);

    var grab = 0;
    function posToScroll(clientY) {
      var r = lane.getBoundingClientRect();
      var p = travel > 0 ? (clientY - grab - r.top - busH / 2) / travel : 0;
      setTop(Math.min(1, Math.max(0, p)) * maxScroll);
      schedule();
    }
    function onDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      measure();
      var onBus = bus.contains(e.target);
      if (onBus) {
        var br = bus.getBoundingClientRect();
        grab = e.clientY - (br.top + br.height / 2);
      } else { grab = 0; }
      dragging = true;
      setMoving(true);
      rail.classList.add('rbs--drag');
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
      posToScroll(e.clientY);
    }
    function onMove(e) { if (dragging) { setMoving(true); posToScroll(e.clientY); } }
    function onUp() {
      if (!dragging) return;
      dragging = false;
      rail.classList.remove('rbs--drag');
      setMoving(false);
      schedule();
    }
    [bus, hit].forEach(function (el) {
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', onUp);
      el.addEventListener('lostpointercapture', onUp);
    });

    measure();
    cur = target;
    curY = prevY = cur * travel;
    schedule();

    window.__otRobotBus = { refresh: onResize };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
/* ============ /ROBOT TRAIN SCROLLBAR JS ============ */


/* ============================================================
   ORYTINGO — Modern Interactive Hero Section Scripts
   (Interactive Grid Canvas + Variable Font Text Pressure Lockup)
============================================================ */
(() => {
  function initInteractiveHero() {
    const heroSection = document.getElementById("home");
    const canvas = document.getElementById("interactiveGridCanvas");
    const container = document.getElementById("heroCanvasWrap");
    if (!heroSection || !canvas || !container) return;

    /* Lock hero height on mobile once on load to prevent address-bar scroll jumping across all browsers */
    const lockMobileHeroHeight = () => {
      if (window.innerWidth <= 1024) {
        const nav = document.querySelector(".nav-bar, .navbar, .site-header");
        const navH = nav ? nav.offsetHeight : 64;
        const availableH = window.innerHeight - navH;
        const targetH = Math.max(availableH, 480);
        document.documentElement.style.setProperty("--hero-locked-height", targetH + "px");
      } else {
        document.documentElement.style.removeProperty("--hero-locked-height");
      }
    };
    lockMobileHeroHeight();

    let lastHeroLockWidth = window.innerWidth;
    window.addEventListener("resize", () => {
      if (Math.abs(window.innerWidth - lastHeroLockWidth) > 30) {
        lastHeroLockWidth = window.innerWidth;
        lockMobileHeroHeight();
      }
    }, { passive: true });

    window.addEventListener("orientationchange", () => {
      setTimeout(() => {
        lastHeroLockWidth = window.innerWidth;
        lockMobileHeroHeight();
        if (typeof resize === "function") resize();
      }, 200);
    }, { passive: true });

    let scheduleWordmark = null;
    let cachedHeroRect = heroSection.getBoundingClientRect();
    const updateCachedHeroRect = () => {
      cachedHeroRect = heroSection.getBoundingClientRect();
      if (typeof scheduleWordmark === "function" && cachedHeroRect.bottom > 0 && cachedHeroRect.top < window.innerHeight) {
        scheduleWordmark();
      }
    };
    window.addEventListener("scroll", updateCachedHeroRect, { passive: true });
    window.addEventListener("resize", updateCachedHeroRect, { passive: true });

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    /* --- 1. Interactive Grid Canvas --- */
    const config = {
      color: "#FF813E",
      cellSize: 56,
      mobileCellSize: 50,
      tabletCellSize: 56,
      radius: 160,
      mobileRadius: 95,
      tabletRadius: 120,
      holdTime: 350,
      fadeDuration: 650,
      lineWidth: 1.4,
      maxOpacity: 0.9,
      fillOpacity: 0.05,
      gridOpacity: 0,
      clickPulse: true,
      pulseSpeed: 620
    };

    const smoothstep = (t) => t * t * (3 - 2 * t);

    function parseHexRgb(hex) {
      const clean = hex.replace("#", "");
      const normalized = clean.length === 3
        ? clean.split("").map((c) => c + c).join("")
        : clean;
      const num = parseInt(normalized.slice(0, 6), 16);
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }

    const [r, g, b] = parseHexRgb(config.color);

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let offsetX = 0;
    let offsetY = 0;
    let activeCellSize = config.cellSize;
    let halfCell = config.cellSize / 2;
    let activeRadius = config.radius;
    let intensities = new Float32Array(0);
    let timestamps = new Float64Array(0);
    const pulses = [];
    let rafId = 0;
    let isRunning = false;
    let lastTime = 0;

    const getCellCenterX = (index) => offsetX + (index % cols) * activeCellSize + halfCell;
    const getCellCenterY = (index) => offsetY + Math.floor(index / cols) * activeCellSize + halfCell;

    let lastWidth = 0;
    let lastHeight = 0;
    let topSvgHeight = 64;
    let bottomSvgHeight = 80;
    let colTopY = new Float32Array(0);
    let colBottomY = new Float32Array(0);
    let cachedClipPath = null;

    const getCurveTopY = (px) => {
      const u = Math.max(0, Math.min(1, px / Math.max(width, 1)));
      return ((18 + 100 * u * (1 - u)) / 80) * topSvgHeight;
    };

    const getCurveBottomY = (px) => {
      const u = Math.max(0, Math.min(1, px / Math.max(width, 1)));
      const normY = (65 - 110 * u * (1 - u)) / 90;
      return height - bottomSvgHeight + (normY * bottomSvgHeight);
    };

    const isInsideCurves = (cx, cy, colIdx) => {
      const topY = (colIdx !== undefined && colIdx >= 0 && colIdx < colTopY.length) ? colTopY[colIdx] : getCurveTopY(cx);
      const bottomY = (colIdx !== undefined && colIdx >= 0 && colIdx < colBottomY.length) ? colBottomY[colIdx] : getCurveBottomY(cx);
      return cy >= topY - halfCell - 1 && cy <= bottomY + halfCell + 1;
    };

    const resize = () => {
      const newWidth = container.offsetWidth || heroSection.offsetWidth || window.innerWidth;
      const newHeight = container.offsetHeight || heroSection.offsetHeight || window.innerHeight;

      // Ignore mobile address bar dynamic changes (< 120px) across all phones & tablets
      const isMobile = newWidth < 640;
      const isMobileOrTablet = newWidth <= 1024;
      const heightThreshold = isMobileOrTablet ? 120 : 6;
      if (lastWidth > 0 && Math.abs(newWidth - lastWidth) < 3 && Math.abs(newHeight - lastHeight) < heightThreshold) {
        return;
      }

      const topSvg = document.querySelector(".hero-curve-top svg");
      const bottomSvg = document.querySelector(".hero-curve-bottom svg");

      const getTopSvgHeight = (w) => {
        if (topSvg) {
          const r = topSvg.getBoundingClientRect();
          if (r && r.height > 0) return r.height;
          if (topSvg.clientHeight > 0) return topSvg.clientHeight;
        }
        return w < 640 ? 32 : (w < 768 ? 48 : (w < 1024 ? 56 : 64));
      };

      const getBottomSvgHeight = (w) => {
        if (bottomSvg) {
          const r = bottomSvg.getBoundingClientRect();
          if (r && r.height > 0) return r.height;
          if (bottomSvg.clientHeight > 0) return bottomSvg.clientHeight;
        }
        return w < 640 ? 40 : (w < 768 ? 56 : (w < 1024 ? 64 : 80));
      };

      topSvgHeight = getTopSvgHeight(newWidth);
      bottomSvgHeight = getBottomSvgHeight(newWidth);

      const isSafari = document.documentElement.classList.contains("is-webkit-safari") || /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
      const maxDpr = isMobile ? 1.25 : (isSafari ? 1.5 : 1.75);
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

      lastWidth = newWidth;
      lastHeight = newHeight;
      width = newWidth;
      height = newHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let cs = config.cellSize;
      let rad = config.radius;
      if (width < 640) {
        cs = config.mobileCellSize;
        rad = config.mobileRadius;
      } else if (width < 1024) {
        cs = config.tabletCellSize;
        rad = config.tabletRadius;
      }

      activeCellSize = cs;
      halfCell = cs / 2;
      activeRadius = rad;
      cols = Math.ceil(width / activeCellSize) + 1;
      rows = Math.ceil(height / activeCellSize) + 1;
      offsetX = (width - cols * activeCellSize) / 2;
      offsetY = (height - rows * activeCellSize) / 2;
      intensities = new Float32Array(cols * rows);
      timestamps = new Float64Array(cols * rows);

      // Precompute column boundary curves for instant array lookup
      colTopY = new Float32Array(cols);
      colBottomY = new Float32Array(cols);
      for (let c = 0; c < cols; c++) {
        const cx = offsetX + c * activeCellSize + halfCell;
        colTopY[c] = getCurveTopY(cx);
        colBottomY[c] = getCurveBottomY(cx);
      }

      // Exact mathematical quadratic Bezier clip matching the SVG curves 100%
      if (typeof Path2D !== "undefined" && width > 0 && height > 0) {
        cachedClipPath = new Path2D();
        // Top curve: M0,18 Q720,68 1440,18
        cachedClipPath.moveTo(0, (18 / 80) * topSvgHeight);
        cachedClipPath.quadraticCurveTo(
          width * 0.5, (68 / 80) * topSvgHeight,
          width, (18 / 80) * topSvgHeight
        );
        // Bottom curve: M1440,65 Q720,10 0,65
        cachedClipPath.lineTo(width, height - bottomSvgHeight + (65 / 90) * bottomSvgHeight);
        cachedClipPath.quadraticCurveTo(
          width * 0.5, height - bottomSvgHeight + (10 / 90) * bottomSvgHeight,
          0, height - bottomSvgHeight + (65 / 90) * bottomSvgHeight
        );
        cachedClipPath.closePath();
      }

      updateCachedHeroRect();
    };

    const illuminateAt = (px, py, multiplier = 1) => {
      const rad = Math.max(activeRadius, 1);
      const radSq = rad * rad;
      const now = performance.now();

      const minCol = Math.max(0, Math.floor((px - rad - offsetX) / activeCellSize));
      const maxCol = Math.min(cols - 1, Math.floor((px + rad - offsetX) / activeCellSize));
      const minRow = Math.max(0, Math.floor((py - rad - offsetY) / activeCellSize));
      const maxRow = Math.min(rows - 1, Math.floor((py + rad - offsetY) / activeCellSize));

      for (let rIdx = minRow; rIdx <= maxRow; rIdx++) {
        const cy = offsetY + rIdx * activeCellSize + halfCell;
        const dy = cy - py;
        const dySq = dy * dy;
        for (let c = minCol; c <= maxCol; c++) {
          if (!isInsideCurves(0, cy, c)) continue;

          const cx = offsetX + c * activeCellSize + halfCell;
          const dx = cx - px;
          const distSq = dx * dx + dySq;
          if (distSq > radSq) continue;

          const dist = Math.sqrt(distSq);
          const val = smoothstep(1 - dist / rad) * config.maxOpacity * multiplier;
          const idx = rIdx * cols + c;
          if (val > intensities[idx]) {
            intensities[idx] = val;
            timestamps[idx] = now;
          } else if (val > 0) {
            timestamps[idx] = now;
          }
        }
      }
    };

    const renderFrame = (now) => {
      // Pause canvas loop when hero is scrolled completely out of view
      const heroRect = cachedHeroRect;
      if (heroRect.bottom <= 0 || heroRect.top >= window.innerHeight) {
        isRunning = false;
        return;
      }

      const dt = Math.min(now - lastTime, 50);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Subtle resting architectural grid lines
      if (config.gridOpacity > 0) {
        ctx.strokeStyle = "rgba(245, 245, 245, " + config.gridOpacity + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const x = Math.round(offsetX + c * activeCellSize) + 0.5;
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
        for (let row = 0; row <= rows; row++) {
          const y = Math.round(offsetY + row * activeCellSize) + 0.5;
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();
      }

      // Expanding click/tap pulse waves
      const maxDiag = Math.hypot(width, height);
      for (let i = pulses.length - 1; i >= 0; i--) {
        const pulse = pulses[i];
        const radiusNow = ((now - pulse.t0) / 1000) * config.pulseSpeed;
        if (radiusNow > maxDiag) {
          pulses.splice(i, 1);
          continue;
        }
        const band = activeCellSize;
        const minCol = Math.max(0, Math.floor((pulse.x - radiusNow - band - offsetX) / activeCellSize));
        const maxCol = Math.min(cols - 1, Math.floor((pulse.x + radiusNow + band - offsetX) / activeCellSize));
        const minRow = Math.max(0, Math.floor((pulse.y - radiusNow - band - offsetY) / activeCellSize));
        const maxRow = Math.min(rows - 1, Math.floor((pulse.y + radiusNow + band - offsetY) / activeCellSize));

        for (let row = minRow; row <= maxRow; row++) {
          const cy = offsetY + row * activeCellSize + halfCell;
          const dy = cy - pulse.y;
          const dySq = dy * dy;
          for (let col = minCol; col <= maxCol; col++) {
            if (!isInsideCurves(0, cy, col)) continue;

            const idx = row * cols + col;
            const cx = offsetX + col * activeCellSize + halfCell;
            const dx = cx - pulse.x;
            const dist = Math.sqrt(dx * dx + dySq);
            if (Math.abs(dist - radiusNow) < band / 2) {
              if (config.maxOpacity > intensities[idx]) {
                intensities[idx] = config.maxOpacity * 0.75;
                timestamps[idx] = now;
              }
            }
          }
        }
      }

      let hasActive = pulses.length > 0;
      const fadeStep = dt / Math.max(config.fadeDuration, 16);

      // Clip canvas drawing to exact curved aperture matching the SVG curve line
      ctx.save();
      if (cachedClipPath) {
        ctx.clip(cachedClipPath);
      }

      // Hardware-accelerated direct GPU rendering on Metal & WebKit:
      // Single state setup outside loop + native fillRect/strokeRect with zero string allocations
      ctx.lineWidth = config.lineWidth;
      ctx.strokeStyle = config.color;
      ctx.fillStyle = config.color;

      for (let i = 0; i < intensities.length; i++) {
        let val = intensities[i];
        if (val <= 0.005) continue;

        if (now - timestamps[i] > config.holdTime) {
          val = Math.max(0, val - fadeStep);
          intensities[i] = val;
          if (val <= 0.005) continue;
        }

        hasActive = true;
        const col = i % cols;
        const row = (i / cols) | 0;
        const cx = offsetX + col * activeCellSize + halfCell;
        const cy = offsetY + row * activeCellSize + halfCell;
        const x = cx - halfCell + 0.5;
        const y = cy - halfCell + 0.5;
        const size = activeCellSize - 1;

        if (config.fillOpacity > 0) {
          ctx.globalAlpha = val * config.fillOpacity;
          ctx.fillRect(x, y, size, size);
        }
        ctx.globalAlpha = val;
        ctx.strokeRect(x, y, size, size);
      }

      ctx.restore();
      ctx.globalAlpha = 1.0;

      if (hasActive) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        isRunning = false;
      }
    };

    const startLoop = () => {
      if (!isRunning) {
        isRunning = true;
        lastTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const isPointerInsideHero = (clientX, clientY) => {
      const rect = cachedHeroRect;
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return false;
      }
      return isInsideCurves(clientX - rect.left, clientY - rect.top);
    };

    let lastPulseTime = 0;
    const triggerPulseAt = (clientX, clientY) => {
      if (!config.clickPulse) return;
      const now = performance.now();
      if (now - lastPulseTime < 450) return;
      lastPulseTime = now;
      pulses.push({
        x: clientX - cachedHeroRect.left,
        y: clientY - cachedHeroRect.top,
        t0: now
      });
      startLoop();
    };

    const triggerEntrancePulse = () => {
      if (width <= 0 || height <= 0) return;
      pulses.push({
        x: width * 0.5,
        y: height * 0.44,
        t0: performance.now()
      });
      startLoop();
    };

    if ("ResizeObserver" in window) {
      const resizeObserver = new ResizeObserver(() => {
        resize();
        startLoop();
      });
      resizeObserver.observe(heroSection);
    } else {
      window.addEventListener("resize", () => {
        resize();
        startLoop();
      }, { passive: true });
    }

    resize();

    if (window.PointerEvent) {
      window.addEventListener("pointermove", (e) => {
        if (!isPointerInsideHero(e.clientX, e.clientY)) return;
        illuminateAt(e.clientX - cachedHeroRect.left, e.clientY - cachedHeroRect.top);
        startLoop();
      }, { passive: true });

      window.addEventListener("pointerdown", (e) => {
        if (!isPointerInsideHero(e.clientX, e.clientY)) return;
        triggerPulseAt(e.clientX, e.clientY);
        illuminateAt(e.clientX - cachedHeroRect.left, e.clientY - cachedHeroRect.top, 1.15);
        startLoop();
      }, { passive: true });
    } else {
      window.addEventListener("mousemove", (e) => {
        if (!isPointerInsideHero(e.clientX, e.clientY)) return;
        illuminateAt(e.clientX - cachedHeroRect.left, e.clientY - cachedHeroRect.top);
        startLoop();
      }, { passive: true });

      window.addEventListener("touchmove", (e) => {
        if (!e.touches || !e.touches[0]) return;
        const t = e.touches[0];
        if (!isPointerInsideHero(t.clientX, t.clientY)) return;
        illuminateAt(t.clientX - cachedHeroRect.left, t.clientY - cachedHeroRect.top);
        startLoop();
      }, { passive: true });

      window.addEventListener("touchstart", (e) => {
        if (!e.touches || !e.touches[0]) return;
        const t = e.touches[0];
        if (!isPointerInsideHero(t.clientX, t.clientY)) return;
        triggerPulseAt(t.clientX, t.clientY);
        illuminateAt(t.clientX - cachedHeroRect.left, t.clientY - cachedHeroRect.top, 1.15);
        startLoop();
      }, { passive: true });
    }


    /* --- 2. TextPressureLockup (Variable Font Proximity Reaction) --- */
    const lockupContainer = document.getElementById("heroLockupContainer");
    const wordmarkTitle = document.getElementById("heroWordmark");
    const charSpans = document.querySelectorAll("#heroCharsWrap .orytingo-char-span");
    const desktopSuffix = document.getElementById("heroDesktopLogoSuffix");
    const desktopBox = document.getElementById("heroDesktopLogoBox");

    if (lockupContainer && wordmarkTitle && charSpans.length) {
      const minFontSize = 24;
      let fontSize = minFontSize;
      const chars = Array.from(charSpans);

      // Relative metrics cache: completely eliminates forced layout thrashing inside requestAnimationFrame
      const cachedMetrics = {
        maxDist: 140,
        chars: [], // array of { relX, relY } relative to heroSection
        logo: null // { relX, relY } relative to heroSection
      };

      // Initialize cursor directly at hero center so animation has zero startup delay
      const initialHeroRect = cachedHeroRect;
      const initialCenterX = initialHeroRect.left + (initialHeroRect.width > 0 ? initialHeroRect.width * 0.5 : window.innerWidth * 0.5);
      const initialCenterY = initialHeroRect.top + (initialHeroRect.height > 0 ? initialHeroRect.height * 0.45 : window.innerHeight * 0.35);

      const mouse = { x: initialCenterX, y: initialCenterY };
      const cursor = { x: initialCenterX, y: initialCenterY };
      let hasPointerInteracted = false;
      let lastTouchTime = 0;
      let animStartTime = 0;

      const distBetween = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

      const getAttr = (distance, maxDist, minVal, maxVal) => {
        const t = Math.max(0, Math.min(1, 1 - distance / Math.max(maxDist, 1)));
        const smooth = t * t * (3 - 2 * t);
        return minVal + smooth * (maxVal - minVal);
      };

      const updateCharMetrics = () => {
        const heroRect = cachedHeroRect;
        const titleRect = wordmarkTitle.getBoundingClientRect();
        if (titleRect.width <= 0) return;

        cachedMetrics.maxDist = Math.max(titleRect.width / 2.5, 140);

        // Batch all reads outside RAF loops
        cachedMetrics.chars = chars.map((span) => {
          const r = span.getBoundingClientRect();
          return {
            relX: (r.left + r.width / 2) - heroRect.left,
            relY: (r.top + r.height / 2) - heroRect.top
          };
        });

        if (desktopSuffix) {
          const sr = desktopSuffix.getBoundingClientRect();
          if (sr.width > 0) {
            cachedMetrics.logo = {
              relX: (sr.left + sr.width / 2) - heroRect.left,
              relY: (sr.top + sr.height / 2) - heroRect.top
            };
          } else {
            cachedMetrics.logo = null;
          }
        }
      };

      const updateLockupSize = () => {
        updateCachedHeroRect();
        // Measure unscaled offsetWidth / clientWidth to avoid CSS transform scale distortions
        const w = lockupContainer.offsetWidth || lockupContainer.clientWidth || (heroSection.clientWidth - 28);
        if (w <= 0) return;

        const isMobile = w < 640;
        const suffixRatio = isMobile ? 1.5 : 1.6;
        const divisor = isMobile ? 0.77 : 0.72;
        const totalUnits = chars.length + suffixRatio;
        const computed = Math.max(minFontSize, Math.min(148, w / (totalUnits * divisor)));
        fontSize = Math.round(computed);

        wordmarkTitle.style.fontSize = fontSize + "px";

        if (desktopBox) {
          const desktopLogoHeight = Math.round(fontSize * (isMobile ? 1.30 : 1.36));
          const desktopLogoWidth = Math.round(desktopLogoHeight * 1.1);
          desktopBox.style.height = desktopLogoHeight + "px";
          desktopBox.style.width = desktopLogoWidth + "px";
        }

        // Cache positions right after reflow
        requestAnimationFrame(updateCharMetrics);
      };

      updateLockupSize();

      // 1. ResizeObserver on lockupContainer (handles mobile container changes, rotation, font swap)
      if ("ResizeObserver" in window) {
        const lockupObserver = new ResizeObserver(() => {
          updateLockupSize();
        });
        lockupObserver.observe(lockupContainer);
      } else {
        window.addEventListener("resize", updateLockupSize, { passive: true });
      }

      // 2. Window load event (when external assets, images, and fonts finish completely)
      window.addEventListener("load", () => {
        updateLockupSize();
        resize();
      }, { passive: true });

      // 3. Web fonts ready event (when variable font Sora finishes downloading over network)
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          updateLockupSize();
        });
      }

      // 4. Orientation change (mobile landscape/portrait rotation)
      window.addEventListener("orientationchange", () => {
        setTimeout(() => {
          updateLockupSize();
          resize();
        }, 120);
      }, { passive: true });

      // 5. Back/forward cache and page refresh
      window.addEventListener("pageshow", () => {
        updateLockupSize();
        resize();
      }, { passive: true });

      // 6. Start hero animations only after page loader finishes to keep loading 100% smooth
      let isHeroActive = false;
      let isWordmarkActive = false;

      scheduleWordmark = () => {
        if (!isWordmarkActive) {
          isWordmarkActive = true;
          requestAnimationFrame(animateWordmark);
        }
      };

      const startHeroLoop = () => {
        if (isHeroActive) return;
        isHeroActive = true;
        animStartTime = performance.now();
        lastTouchTime = performance.now();
        updateLockupSize();
        updateCharMetrics();
        scheduleWordmark();
        setTimeout(triggerEntrancePulse, 140);
      };

      const root = document.documentElement;
      const hadPageLoader = root.classList.contains("page-loading");
      if (hadPageLoader) {
        const loaderObs = new MutationObserver(() => {
          if (!root.classList.contains("page-loading")) {
            loaderObs.disconnect();
            startHeroLoop();
          }
        });
        loaderObs.observe(root, { attributes: true, attributeFilter: ["class"] });
        // Safety timeout in case loader is removed abruptly
        setTimeout(startHeroLoop, 4500);
      } else {
        startHeroLoop();
        // Safety checks for initial layout settling on slower mobile devices when loader isn't active
        setTimeout(updateLockupSize, 200);
        setTimeout(updateLockupSize, 600);
      }

      const updatePointer = (clientX, clientY) => {
        cursor.x = clientX;
        cursor.y = clientY;
        hasPointerInteracted = true;
        lastTouchTime = performance.now();
        scheduleWordmark();
      };

      const onPointerMoveWordmark = (e) => {
        updatePointer(e.clientX, e.clientY);
      };

      const onTouchMoveWordmark = (e) => {
        if (e.touches && e.touches.length > 0) {
          updatePointer(e.touches[0].clientX, e.touches[0].clientY);
        }
      };

      if (window.PointerEvent) {
        window.addEventListener("pointermove", onPointerMoveWordmark, { passive: true });
        window.addEventListener("pointerup", () => { lastTouchTime = performance.now(); scheduleWordmark(); }, { passive: true });
        window.addEventListener("pointercancel", () => { lastTouchTime = performance.now(); }, { passive: true });
      } else {
        window.addEventListener("mousemove", onPointerMoveWordmark, { passive: true });
        window.addEventListener("touchmove", onTouchMoveWordmark, { passive: true });
        window.addEventListener("touchstart", onTouchMoveWordmark, { passive: true });
        window.addEventListener("touchend", () => { lastTouchTime = performance.now(); scheduleWordmark(); }, { passive: true });
      }

      let lastWordmarkPaint = 0;

      const animateWordmark = (now) => {
        if (document.hidden) {
          if (isWordmarkActive) requestAnimationFrame(animateWordmark);
          return;
        }

        const heroRect = cachedHeroRect;
        // Pause animation when hero is scrolled completely off-screen, freeing 100% CPU for the rest of the page
        if (heroRect.bottom <= 0 || heroRect.top >= window.innerHeight) {
          isWordmarkActive = false;
          return;
        }

        const isSafari = root.classList.contains("is-webkit-safari");
        const idleTime = now - lastTouchTime;
        const isActivelyTouching = hasPointerInteracted && (idleTime < 800);
        if (isSafari && !isActivelyTouching && (now - lastWordmarkPaint < 30)) {
          requestAnimationFrame(animateWordmark);
          return;
        }
        lastWordmarkPaint = now;

        // Runs continuously in all motion states, gracefully tracking touches and breathing ambiently
        if (!hasPointerInteracted || idleTime > 1400) {
          const elapsed = (now - (animStartTime || now)) / 1000;
          const wave = 0.5 + Math.sin(elapsed * 1.15) * 0.42;
          cursor.x = heroRect.left + heroRect.width * wave;
          cursor.y = heroRect.top + heroRect.height * 0.45;
        }

        mouse.x += (cursor.x - mouse.x) * 0.15;
        mouse.y += (cursor.y - mouse.y) * 0.15;

        const maxDist = cachedMetrics.maxDist || 140;

        // Pure write phase — ZERO getBoundingClientRect() inside the loop!
        if (cachedMetrics.chars.length === chars.length) {
          const isMobileScreen = window.innerWidth <= 1024;
          const weightStep = isSafari
            ? (isActivelyTouching ? 50 : 90)
            : (isActivelyTouching ? 40 : (isMobileScreen ? 80 : 25));

          for (let i = 0; i < chars.length; i++) {
            const span = chars[i];
            const pt = cachedMetrics.chars[i];
            const charCenter = {
              x: heroRect.left + pt.relX,
              y: heroRect.top + pt.relY
            };
            const d = distBetween(mouse, charCenter);

            const rawWght = getAttr(d, maxDist, 220, 800);
            const steppedWght = Math.round(rawWght / weightStep) * weightStep;
            const fvs = '"wght" ' + steppedWght;
            if (span.dataset.fvs !== fvs) {
              span.dataset.fvs = fvs;
              span.style.fontVariationSettings = fvs;
              span.style.webkitFontVariationSettings = fvs;
            }

            const sx = getAttr(d, maxDist, 0.94, 1.07);
            const sy = getAttr(d, maxDist, 0.96, 1.04);
            const trans = "translate3d(0,0,0) scale(" + sx.toFixed(3) + "," + sy.toFixed(3) + ")";
            if (span.dataset.trans !== trans) {
              span.dataset.trans = trans;
              span.style.transform = trans;
              span.style.webkitTransform = trans;
            }
          }
        } else {
          updateCharMetrics();
        }

        if (desktopSuffix && cachedMetrics.logo) {
          const logoCenter = {
            x: heroRect.left + cachedMetrics.logo.relX,
            y: heroRect.top + cachedMetrics.logo.relY
          };
          const d = distBetween(mouse, logoCenter);
          const scale = getAttr(d, maxDist, 1, 1.08);
          const dy = getAttr(d, maxDist, 0, -4);
          const logoTrans = "translate3d(0," + dy.toFixed(2) + "px,0) scale(" + scale.toFixed(3) + ")";
          if (desktopSuffix.dataset.trans !== logoTrans) {
            desktopSuffix.dataset.trans = logoTrans;
            desktopSuffix.style.transform = logoTrans;
            desktopSuffix.style.webkitTransform = logoTrans;
          }
        }

        requestAnimationFrame(animateWordmark);
      };
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initInteractiveHero);
  } else {
    initInteractiveHero();
  }
})();
