import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(root, "src/a11y-motion-kit.css"), "utf8");
const esm = readFileSync(join(root, "src/a11y-motion-kit.js"), "utf8");
const globalJs = readFileSync(join(root, "src/a11y-motion-kit.global.js"), "utf8");

test("CSS exposes motion and focus tokens", () => {
  for (const token of [
    "--amk-duration",
    "--amk-easing",
    "--amk-distance",
    "--amk-stagger",
    "--amk-focus-color",
    "--amk-focus-width",
    "--amk-focus-offset",
  ]) {
    assert.match(css, new RegExp(token + "\\s*:"));
  }
});

test("CSS includes entrance presets", () => {
  for (const name of ["fade-up", "fade-in", "scale-in", "slide-start", "slide-end"]) {
    assert.match(css, new RegExp("\\.amk-" + name + "\\b"));
    assert.match(css, new RegExp('\\[data-amk="' + name + '"\\]'));
    assert.match(css, new RegExp("@keyframes amk-" + name + "\\b"));
  }
});

test("CSS includes hover, glow, and focus presets", () => {
  assert.match(css, /\.amk-lift\b/);
  assert.match(css, /\.amk-glow\b/);
  assert.match(css, /\.amk-glow-hover\b/);
  assert.match(css, /\.amk-ambient\b/);
  assert.match(css, /:focus-visible/);
});

test("CSS respects prefers-reduced-motion and data-motion=reduced", () => {
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /\[data-motion="reduced"\]/);
  assert.match(css, /\[data-motion="full"\]/);
});

test("scroll-reveal hiding is gated on the helper class", () => {
  // Hidden state only applies under .amk-ready, which JavaScript adds.
  assert.match(css, /\.amk-ready \[data-amk\]:not\(\.amk-in\)/);
  const hiddenRule = css.match(/\.amk-ready \[data-amk\]:not\(\.amk-in\)\s*\{[^}]*\}/);
  assert.ok(hiddenRule, "expected gated hidden rule");
  assert.match(hiddenRule[0], /opacity:\s*0/);

  // No unconditional rule hides [data-amk] elements.
  const blocks = css.split("}");
  for (const block of blocks) {
    if (!/opacity:\s*0/.test(block)) continue;
    if (!/\[data-amk\]/.test(block)) continue;
    assert.match(block, /\.amk-ready/, "data-amk hidden without .amk-ready: " + block.trim());
  }
});

test("reduced-motion rules restore full opacity", () => {
  const reducedChunks = css.split("@media (prefers-reduced-motion: reduce)")[1] || "";
  assert.match(reducedChunks, /opacity:\s*1\s*!important/);
  const forced = css.split('[data-motion="reduced"]');
  assert.ok(forced.length > 1);
  assert.match(css, /\[data-motion="reduced"\][\s\S]*opacity:\s*1\s*!important/);
});

test("print styles keep content visible", () => {
  const print = css.split("@media print")[1] || "";
  assert.match(print, /opacity:\s*1\s*!important/);
});

test("library files stay tiny", () => {
  assert.ok(gzipSync(css).length < 3500, "css gzip too large");
  assert.ok(gzipSync(esm).length < 3500, "js gzip too large");
  assert.ok(gzipSync(globalJs).length < 3500, "global js gzip too large");
});

test("package metadata is clean", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(pkg.version, "1.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.scripts.test, "node --test");
  assert.ok(pkg.exports["."]);
  assert.ok(pkg.exports["./css"] || pkg.exports["./a11y-motion-kit.css"]);
});

/* ---------------- Minimal DOM for API tests ---------------- */

function createEnv(options = {}) {
  const listeners = new Map();
  function Emitter() {
    this._l = new Map();
  }
  Emitter.prototype.addEventListener = function (type, fn) {
    if (!this._l.has(type)) this._l.set(type, new Set());
    this._l.get(type).add(fn);
  };
  Emitter.prototype.removeEventListener = function (type, fn) {
    this._l.get(type)?.delete(fn);
  };
  Emitter.prototype.dispatchEvent = function (event) {
    for (const fn of this._l.get(event.type) || []) fn(event);
    return true;
  };

  class ClassList {
    constructor(el) { this.el = el; this.set = new Set(); }
    add(c) { this.set.add(c); this.el._syncClass(); }
    remove(c) { this.set.delete(c); this.el._syncClass(); }
    contains(c) { return this.set.has(c); }
    toggle(c, force) {
      const on = force == null ? !this.set.has(c) : !!force;
      if (on) this.set.add(c); else this.set.delete(c);
      this.el._syncClass();
      return on;
    }
  }

  class El extends Emitter {
    constructor(tag) {
      super();
      this.tagName = tag.toUpperCase();
      this.attrs = new Map();
      this.children = [];
      this.parent = null;
      this.styleProps = new Map();
      this.classList = new ClassList(this);
      this.rect = { top: 0, bottom: 40, left: 0, right: 40 };
      const self = this;
      this.style = {
        setProperty(k, v) { self.styleProps.set(k, String(v)); },
        removeProperty(k) { self.styleProps.delete(k); },
        getPropertyValue(k) { return self.styleProps.get(k) || ""; },
      };
    }
    _syncClass() { this.attrs.set("class", [...this.classList.set].join(" ")); }
    setAttribute(k, v) {
      this.attrs.set(k, String(v));
      if (k === "class") {
        this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean));
      }
    }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    hasAttribute(k) { return this.attrs.has(k); }
    removeAttribute(k) {
      this.attrs.delete(k);
      if (k === "class") this.classList.set.clear();
    }
    append(child) { child.parent = this; this.children.push(child); return child; }
    getBoundingClientRect() { return this.rect; }
    closest(sel) {
      let n = this;
      while (n) {
        if (matches(n, sel)) return n;
        n = n.parent;
      }
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        for (const child of node.children) {
          if (matches(child, sel)) out.push(child);
          walk(child);
        }
      };
      walk(this);
      return out;
    }
  }

  function matches(el, sel) {
    if (sel === "[data-amk]") return el.hasAttribute("data-amk");
    if (sel === "[data-amk-stagger]") return el.hasAttribute("data-amk-stagger");
    if (sel === "[data-amk-order]") return el.hasAttribute("data-amk-order");
    if (sel === "[data-amk-delay]") return el.hasAttribute("data-amk-delay");
    return false;
  }

  const html = new El("html");
  const body = html.append(new El("body"));
  const observers = [];

  class IO {
    constructor(cb, opts) {
      this.cb = cb;
      this.opts = opts;
      this.observed = new Set();
      this.disconnected = false;
      observers.push(this);
    }
    observe(el) { this.observed.add(el); }
    unobserve(el) { this.observed.delete(el); }
    disconnect() { this.disconnected = true; this.observed.clear(); }
    trigger(el, isIntersecting = true) {
      this.cb([{ target: el, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 }]);
    }
  }

  const mediaListeners = new Set();
  const media = {
    matches: !!options.reduced,
    addEventListener(type, fn) { if (type === "change") mediaListeners.add(fn); },
    removeEventListener(type, fn) { mediaListeners.delete(fn); },
  };

  const timers = [];
  const doc = {
    documentElement: html,
    readyState: "complete",
    currentScript: null,
    querySelectorAll(sel) { return html.querySelectorAll(sel); },
    addEventListener() {},
  };

  const win = {
    document: doc,
    innerHeight: 800,
    IntersectionObserver: options.noIO ? undefined : IO,
    matchMedia() { return media; },
    setTimeout(fn) { timers.push(fn); return timers.length; },
    clearTimeout(id) { if (id) timers[id - 1] = null; },
    requestAnimationFrame(fn) { fn(); return 1; },
    CustomEvent: class CustomEvent {
      constructor(type, init) { this.type = type; this.detail = init && init.detail; }
    },
    AMK_MANUAL: true,
  };
  win.window = win;
  Object.defineProperty(html, "offsetWidth", { get() { return 1; } });

  const context = vm.createContext(win);
  vm.runInContext(globalJs, context);
  return { win, html, body, observers, timers, media, El, kit: win.A11yMotionKit };
}

function addReveal(env, parent, attrs = {}, rect) {
  const el = env.body.append(new env.El("div"));
  el.setAttribute("data-amk", attrs["data-amk"] || "fade-up");
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (rect) el.rect = rect;
  if (parent && parent !== env.body) {
    // reparent
    env.body.children = env.body.children.filter((c) => c !== el);
    parent.append(el);
  }
  return el;
}

test("global build exposes the API", () => {
  const env = createEnv();
  assert.equal(typeof env.kit.init, "function");
  assert.equal(typeof env.kit.setMotionPreference, "function");
  assert.equal(typeof env.kit.destroy, "function");
  assert.equal(env.kit.version, "1.0.0");
});

test("init hides nothing until observer exists, then marks ready", () => {
  const env = createEnv();
  const below = addReveal(env, env.body, {}, { top: 1200, bottom: 1300 });
  env.kit.init({ failsafeMs: 0 });
  assert.equal(env.html.classList.contains("amk-ready"), true);
  assert.equal(below.classList.contains("amk-in"), false);
  assert.equal(env.observers.length, 1);
  assert.equal(env.observers[0].observed.has(below), true);
});

test("intersection reveals an element and stops observing it", () => {
  const env = createEnv();
  const below = addReveal(env, env.body, {}, { top: 1400, bottom: 1500 });
  env.kit.init({ failsafeMs: 0 });
  env.observers[0].trigger(below, true);
  assert.equal(below.classList.contains("amk-in"), true);
  assert.equal(env.observers[0].observed.has(below), false);
});

test("without IntersectionObserver content is revealed and never hidden", () => {
  const env = createEnv({ noIO: true });
  const el = addReveal(env, env.body, {}, { top: 1400, bottom: 1500 });
  env.kit.init();
  assert.equal(env.html.classList.contains("amk-ready"), false);
  assert.equal(el.classList.contains("amk-in"), true);
});

test("stagger groups assign incremental indexes", () => {
  const env = createEnv();
  const group = env.body.append(new env.El("div"));
  group.setAttribute("data-amk-stagger", "");
  const a = addReveal(env, group, {}, { top: 1200, bottom: 1240 });
  const b = addReveal(env, group, {}, { top: 1260, bottom: 1300 });
  const c = addReveal(env, group, { "data-amk-delay": "150" }, { top: 1320, bottom: 1360 });
  env.kit.init({ failsafeMs: 0 });
  assert.equal(a.style.getPropertyValue("--amk-i"), "0");
  assert.equal(b.style.getPropertyValue("--amk-i"), "1");
  assert.equal(c.style.getPropertyValue("--amk-i"), "2");
  assert.equal(c.style.getPropertyValue("--amk-delay"), "150ms");
});

test("setMotionPreference writes data-motion and rejects unknown values", () => {
  const env = createEnv();
  addReveal(env, env.body);
  env.kit.init({ failsafeMs: 0 });
  assert.equal(env.kit.setMotionPreference("reduced"), "reduced");
  assert.equal(env.html.getAttribute("data-motion"), "reduced");
  assert.equal(env.kit.getMotionPreference(), "reduced");
  assert.equal(env.kit.isReducedMotion(), true);

  env.kit.setMotionPreference("full");
  assert.equal(env.html.getAttribute("data-motion"), "full");
  assert.equal(env.kit.isReducedMotion(), false);

  env.kit.setMotionPreference("system");
  assert.equal(env.html.getAttribute("data-motion"), null);
  assert.equal(env.kit.getMotionPreference(), "system");

  assert.throws(() => env.kit.setMotionPreference("sometimes"), /system/);
});

test("reduced preference reveals elements so they are not left waiting", () => {
  const env = createEnv();
  const below = addReveal(env, env.body, {}, { top: 1600, bottom: 1700 });
  env.kit.init({ failsafeMs: 0 });
  assert.equal(below.classList.contains("amk-in"), false);
  env.kit.setMotionPreference("reduced");
  assert.equal(below.classList.contains("amk-in"), true);
});

test("system preference follows prefers-reduced-motion", () => {
  const env = createEnv({ reduced: true });
  env.kit.init({ failsafeMs: 0 });
  assert.equal(env.kit.getMotionPreference(), "system");
  assert.equal(env.kit.isReducedMotion(), true);
  env.kit.setMotionPreference("full");
  assert.equal(env.kit.isReducedMotion(), false);
});

test("replay restarts visible elements", () => {
  const env = createEnv();
  const visible = addReveal(env, env.body, {}, { top: 20, bottom: 80 });
  env.kit.init({ failsafeMs: 0 });
  env.observers[0].trigger(visible, true);
  assert.equal(visible.classList.contains("amk-in"), true);
  env.kit.replay();
  assert.equal(visible.classList.contains("amk-in"), true);
});

test("destroy removes helper classes, observers, and motion overrides", () => {
  const env = createEnv();
  const el = addReveal(env, env.body, {}, { top: 1200, bottom: 1300 });
  env.kit.init({ failsafeMs: 0 });
  env.kit.setMotionPreference("reduced");
  env.kit.destroy();
  assert.equal(env.html.classList.contains("amk-ready"), false);
  assert.equal(el.classList.contains("amk-in"), false);
  assert.equal(env.observers[0].disconnected, true);
  assert.equal(env.html.getAttribute("data-motion"), null);
  assert.equal(env.html.getAttribute("data-amk-motion"), null);
});

test("failsafe reveals on-screen elements if the observer stays silent", () => {
  const env = createEnv();
  const visible = addReveal(env, env.body, {}, { top: 10, bottom: 60 });
  const below = addReveal(env, env.body, {}, { top: 1800, bottom: 1900 });
  env.kit.init({ failsafeMs: 2500 });
  assert.equal(visible.classList.contains("amk-in"), false);
  env.timers.filter(Boolean).forEach((fn) => fn());
  assert.equal(visible.classList.contains("amk-in"), true);
  assert.equal(below.classList.contains("amk-in"), false);
});

test("ES module source exports the same API names", () => {
  for (const name of ["init", "refresh", "replay", "setMotionPreference", "getMotionPreference", "destroy"]) {
    assert.match(esm, new RegExp("export (const|function|\\{)[^;]*" + name + "|export \\{[^}]*" + name));
  }
  assert.match(esm, /export default A11yMotionKit/);
});
