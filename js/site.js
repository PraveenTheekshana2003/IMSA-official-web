(() => {
  const REVEAL_SELECTORS = [
    ".section",
    ".section-soft",
    ".hero-panel",
    ".feature-card",
    ".content-card",
    ".stat-card",
    ".tool-panel",
    ".card-a",
    ".cm",
    ".row-i",
    ".imsa-footer"
  ];

  const REVEAL_QUERY = REVEAL_SELECTORS.join(",");
  let observer = null;
  let revealCounter = 0;

  function initNavbar() {
    const toggle = document.querySelector(".imsa-nav-toggle");
    const navLinks = document.getElementById("imsaNavLinks") || document.querySelector(".imsa-nav-links");

    if (toggle && navLinks) {
      const setExpanded = (isOpen) => {
        navLinks.classList.toggle("open", isOpen);
        navLinks.classList.toggle("show", isOpen);
        toggle.setAttribute("aria-expanded", String(isOpen));
      };

      toggle.addEventListener("click", (event) => {
        event.stopPropagation();
        const isOpen = navLinks.classList.contains("open") || navLinks.classList.contains("show");
        setExpanded(!isOpen);
      });

      navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setExpanded(false));
      });

      document.addEventListener("click", (event) => {
        if (!navLinks.contains(event.target) && !toggle.contains(event.target)) {
          setExpanded(false);
        }
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          setExpanded(false);
        }
      });
    }

    const currentFile = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    const links = document.querySelectorAll(".imsa-nav-links .nav-link");
    if (!links.length) return;

    const hasExplicitActive = Array.from(links).some((a) => a.classList.contains("active"));
    if (hasExplicitActive) return;

    links.forEach((a) => {
      const href = (a.getAttribute("href") || "").split("#")[0].toLowerCase();
      const isMatch =
        href === currentFile ||
        (currentFile === "article.html" && href === "articles.html") ||
        (currentFile === "learn_more.html" && href === "topics.html");
      a.classList.toggle("active", isMatch);
    });
  }

  function isNearViewport(el, viewportHeight) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    return rect.top < viewportHeight * 0.94 && rect.bottom > 0;
  }

  function hasInitializedAncestor(el) {
    return Boolean(el.parentElement && el.parentElement.closest('[data-imsa-reveal-init="1"]'));
  }

  function applyRevealToElements(elements, immediate = false) {
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

    elements.forEach((el) => {
      if (el.dataset.imsaRevealInit === "1") return;
      if (hasInitializedAncestor(el)) return;
      el.dataset.imsaRevealInit = "1";

      if (immediate) {
        el.classList.add("reveal-on-scroll", "is-visible");
        return;
      }

      el.classList.add("reveal-on-scroll");
      const stagger = Math.min((revealCounter % 4) * 70, 210);
      revealCounter += 1;
      el.style.transitionDelay = `${stagger}ms`;

      if (isNearViewport(el, viewportHeight)) {
        requestAnimationFrame(() => el.classList.add("is-visible"));
      } else if (observer) {
        observer.observe(el);
      } else {
        el.classList.add("is-visible");
      }
    });
  }

  function initScrollReveal() {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const supportsIO = "IntersectionObserver" in window;
    const initialTargets = Array.from(document.querySelectorAll(REVEAL_QUERY));

    if (prefersReduced || !supportsIO) {
      applyRevealToElements(initialTargets, true);
      window.imsaRefreshScrollReveal = () => {
        applyRevealToElements(Array.from(document.querySelectorAll(REVEAL_QUERY)), true);
      };
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      {
        root: null,
        rootMargin: "0px 0px -8% 0px",
        threshold: 0.08
      }
    );

    applyRevealToElements(initialTargets, false);

    window.imsaRefreshScrollReveal = () => {
      const candidates = Array.from(document.querySelectorAll(REVEAL_QUERY)).filter(
        (el) => el.dataset.imsaRevealInit !== "1"
      );
      applyRevealToElements(candidates, false);
    };

    const dynamicRoots = [
      document.getElementById("grid"),
      document.getElementById("art"),
      document.getElementById("cmList"),
      document.getElementById("pend"),
      document.getElementById("appr"),
      document.getElementById("msgs")
    ].filter(Boolean);

    if (dynamicRoots.length && "MutationObserver" in window) {
      const domObserver = new MutationObserver(() => {
        window.imsaRefreshScrollReveal();
      });
      dynamicRoots.forEach((root) => {
        domObserver.observe(root, { childList: true, subtree: true });
      });
    }
  }

  function boot() {
    initNavbar();
    initScrollReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();

/* IMSA_REVEAL_SAFEGUARD: guarantee no section stays stuck at opacity 0 */
window.addEventListener("load", () => {
  document.querySelectorAll(".imsa-reveal, [data-reveal], .reveal").forEach((el) => {
    el.classList.add("is-visible", "revealed", "active");
    el.style.opacity = "1";
    el.style.filter = "none";
  });
});

// Show the Admin link only to a signed-in admin
if (localStorage.getItem("ms_role") === "admin") {
  document.querySelectorAll("[data-admin-link]").forEach((a) => (a.style.display = ""));
}
