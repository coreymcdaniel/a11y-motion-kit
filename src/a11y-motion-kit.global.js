(function () {
  "use strict";
  /*!
   * a11y-motion-kit v1.0.0
   * Scroll-reveal helper with stagger, reduced-motion handling, and cleanup.
   * Copyright (c) 2026 Corey McDaniel — MIT License
   * https://github.com/coreymcdaniel/a11y-motion-kit
   */

  const PREFERENCES = ["system", "full", "reduced"];
  const READY = "amk-ready";
  const IN = "amk-in";

  function createMotionKit(win) {
    const doc = win.document;
    const root = doc.documentElement;
    const state = {
      observer: null,
      targets: [],
      preference: "system",
      initialMotionAttr: null,
      changedMotionAttr: false,
      media: null,
      onMediaChange: null,
      failsafe: 0,
      started: false,
      options: {},
    };

    const hasIO = typeof win.IntersectionObserver === "function";

    function systemPrefersReduced() {
      try {
        return !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);
      } catch (_) {
        return false;
      }
    }

    function isReduced() {
      if (state.preference === "reduced") return true;
      if (state.preference === "full") return false;
      return systemPrefersReduced();
    }

    function toArray(list) {
      return Array.prototype.slice.call(list || []);
    }

    function reveal(el) {
      if (!el.classList.contains(IN)) el.classList.add(IN);
      if (state.observer) state.observer.unobserve(el);
    }

    function revealAll() {
      state.targets.forEach(reveal);
    }

    function applyStagger(scope) {
      toArray(scope.querySelectorAll("[data-amk-stagger]")).forEach((group) => {
        const items = toArray(group.querySelectorAll("[data-amk]")).filter(
          (el) => el.closest("[data-amk-stagger]") === group
        );
        items.forEach((el, i) => el.style.setProperty("--amk-i", String(i)));
      });
      // Explicit per-element order wins: data-amk-order="2"
      toArray(scope.querySelectorAll("[data-amk-order]")).forEach((el) => {
        const n = parseInt(el.getAttribute("data-amk-order"), 10);
        if (!Number.isNaN(n)) el.style.setProperty("--amk-i", String(Math.max(0, n)));
      });
      // Explicit delay in milliseconds: data-amk-delay="150"
      toArray(scope.querySelectorAll("[data-amk-delay]")).forEach((el) => {
        const n = parseFloat(el.getAttribute("data-amk-delay"));
        if (!Number.isNaN(n)) el.style.setProperty("--amk-delay", n + "ms");
      });
    }

    function inViewport(el) {
      const r = el.getBoundingClientRect();
      const h = win.innerHeight || root.clientHeight;
      return r.top < h && r.bottom > 0;
    }

    function collect(scope) {
      const found = toArray(scope.querySelectorAll("[data-amk]"));
      found.forEach((el) => {
        if (state.targets.indexOf(el) === -1) state.targets.push(el);
      });
      return found;
    }

    function observe(list) {
      if (!state.observer) return;
      list.forEach((el) => {
        if (!el.classList.contains(IN)) state.observer.observe(el);
      });
    }

    function init(options) {
      if (state.started) return api;
      const opts = options || {};
      state.options = opts;
      state.started = true;
      state.initialMotionAttr = root.getAttribute("data-motion");

      const scope = opts.root && opts.root.querySelectorAll ? opts.root : doc;
      applyStagger(scope);
      const targets = collect(scope);

      // No IntersectionObserver: leave everything visible and stop here.
      if (!hasIO) {
        targets.forEach((el) => el.classList.add(IN));
        root.setAttribute("data-amk-motion", isReduced() ? "reduced" : "full");
        return api;
      }

      state.observer = new win.IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting || entry.intersectionRatio > 0) reveal(entry.target);
          });
        },
        {
          root: opts.scrollRoot || null,
          rootMargin: opts.rootMargin || "0px 0px -8% 0px",
          threshold: opts.threshold == null ? 0.12 : opts.threshold,
        }
      );

      // Hide only after we know we can reveal again.
      root.classList.add(READY);
      observe(targets);

      // Reduced motion: nothing is hidden by CSS, but mark elements as they arrive
      // so switching back to full motion later does not hide content already seen.

      // Failsafe: if the observer never reports (for example a paused renderer),
      // reveal anything that is on screen.
      const wait = opts.failsafeMs == null ? 2500 : opts.failsafeMs;
      if (wait > 0) {
        state.failsafe = win.setTimeout(() => {
          state.targets.forEach((el) => {
            if (!el.classList.contains(IN) && inViewport(el)) reveal(el);
          });
        }, wait);
      }

      if (win.matchMedia) {
        try {
          state.media = win.matchMedia("(prefers-reduced-motion: reduce)");
          state.onMediaChange = () => {
            root.setAttribute("data-amk-motion", isReduced() ? "reduced" : "full");
            if (isReduced()) revealAll();
            emit();
          };
          if (state.media.addEventListener) state.media.addEventListener("change", state.onMediaChange);
          else if (state.media.addListener) state.media.addListener(state.onMediaChange);
        } catch (_) {
          state.media = null;
        }
      }
      root.setAttribute("data-amk-motion", isReduced() ? "reduced" : "full");
      return api;
    }

    /** Observe elements added after init (for example, after rendering a list). */
    function refresh(scope) {
      const s = scope && scope.querySelectorAll ? scope : doc;
      applyStagger(s);
      const found = collect(s);
      if (!hasIO || !state.observer) {
        found.forEach((el) => el.classList.add(IN));
        return api;
      }
      observe(found);
      return api;
    }

    /** Replay entrance animations for elements currently on screen. */
    function replay(scope) {
      const list = scope && scope.querySelectorAll ? toArray(scope.querySelectorAll("[data-amk]")) : state.targets;
      const visible = list.filter((el) => inViewport(el));
      visible.forEach((el) => el.classList.remove(IN));
      // Force a style flush so the animation restarts.
      void root.offsetWidth;
      const run = () => visible.forEach((el) => el.classList.add(IN));
      if (typeof win.requestAnimationFrame === "function") win.requestAnimationFrame(run);
      else run();
      // Off-screen elements wait for the observer again.
      if (state.observer) {
        list.forEach((el) => {
          if (visible.indexOf(el) === -1) {
            el.classList.remove(IN);
            state.observer.observe(el);
          }
        });
      }
      return api;
    }

    function emit() {
      if (typeof win.CustomEvent !== "function") return;
      root.dispatchEvent(
        new win.CustomEvent("amk:motionchange", {
          detail: { preference: state.preference, reduced: isReduced() },
        })
      );
    }

    /**
     * Set the motion preference.
     * "system" follows prefers-reduced-motion, "reduced" turns movement off,
     * "full" plays animations even when the system asks for reduced motion.
     */
    function setMotionPreference(pref) {
      if (PREFERENCES.indexOf(pref) === -1) {
        throw new TypeError('Motion preference must be "system", "full", or "reduced".');
      }
      state.preference = pref;
      state.changedMotionAttr = true;
      if (pref === "system") {
        if (state.initialMotionAttr == null) root.removeAttribute("data-motion");
        else root.setAttribute("data-motion", state.initialMotionAttr);
      } else {
        root.setAttribute("data-motion", pref);
      }
      root.setAttribute("data-amk-motion", isReduced() ? "reduced" : "full");
      if (isReduced()) revealAll();
      else state.targets.forEach((el) => {
        if (!el.classList.contains(IN) && inViewport(el)) reveal(el);
      });
      emit();
      return state.preference;
    }

    function getMotionPreference() {
      return state.preference;
    }

    /** Remove observers, listeners, and classes added by the helper. */
    function destroy() {
      if (state.observer) state.observer.disconnect();
      if (state.failsafe) win.clearTimeout(state.failsafe);
      if (state.media && state.onMediaChange) {
        if (state.media.removeEventListener) state.media.removeEventListener("change", state.onMediaChange);
        else if (state.media.removeListener) state.media.removeListener(state.onMediaChange);
      }
      root.classList.remove(READY);
      state.targets.forEach((el) => {
        el.classList.remove(IN);
        el.style.removeProperty("--amk-i");
        if (el.hasAttribute("data-amk-delay")) el.style.removeProperty("--amk-delay");
      });
      root.removeAttribute("data-amk-motion");
      if (state.changedMotionAttr) {
        if (state.initialMotionAttr == null) root.removeAttribute("data-motion");
        else root.setAttribute("data-motion", state.initialMotionAttr);
      }
      state.observer = null;
      state.targets = [];
      state.failsafe = 0;
      state.media = null;
      state.onMediaChange = null;
      state.preference = "system";
      state.changedMotionAttr = false;
      state.started = false;
      return api;
    }

    const api = {
      init,
      refresh,
      replay,
      revealAll,
      setMotionPreference,
      getMotionPreference,
      isReducedMotion: isReduced,
      destroy,
      version: "1.0.0",
    };
    return api;
  }

  const hasDom = typeof window !== "undefined" && !!window.document && !!window.document.documentElement;

  const A11yMotionKit = hasDom
    ? createMotionKit(window)
    : {
        init() { return this; },
        refresh() { return this; },
        replay() { return this; },
        revealAll() { return this; },
        setMotionPreference(pref) { return pref; },
        getMotionPreference() { return "system"; },
        isReducedMotion() { return false; },
        destroy() { return this; },
        version: "1.0.0",
      };

  const loadedBy = typeof document !== "undefined" ? document.currentScript : null;

  function autoInit() {
    if (loadedBy && loadedBy.hasAttribute("data-amk-manual")) return;
    if (window.AMK_MANUAL) return;
    A11yMotionKit.init();
  }

  if (hasDom) {
    if (window.document.readyState === "loading") {
      window.document.addEventListener("DOMContentLoaded", autoInit, { once: true });
    } else {
      autoInit();
    }
  }
  if (typeof window !== "undefined") window.A11yMotionKit = A11yMotionKit;
})();
