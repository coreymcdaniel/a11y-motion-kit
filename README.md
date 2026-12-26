# a11y-motion-kit

Tiny, zero-dependency CSS and JavaScript for entrance, glow, and scroll-reveal animations that respect `prefers-reduced-motion` and keep keyboard focus rings crisp.

**Live demo:** [coreymcdaniel.github.io/a11y-motion-kit](https://coreymcdaniel.github.io/a11y-motion-kit/)

The demo lets you switch between System, Full motion, and Reduced motion, replay animations, adjust duration, stagger, and distance, and copy a snippet for each preset.

## Why

Motion can make an interface feel polished, but it can also cause discomfort, hide content when a script fails, or wash out focus indicators. This kit keeps the pleasant parts and avoids those traps:

- Animations are opt-in with a class or a `data-amk` attribute.
- Scroll-revealed content is hidden only after the helper script has started and confirmed it can reveal it again.
- Reduced motion turns movement off and leaves every element fully visible.
- Focus rings are never animated away.

## Quick start

### Copy the files

Copy `src/a11y-motion-kit.css` and either script into your project.

```html
<link rel="stylesheet" href="src/a11y-motion-kit.css">
<script src="src/a11y-motion-kit.global.js" defer></script>

<!-- Plays once on load -->
<h1 class="amk-enter amk-fade-up">Hello</h1>

<!-- Revealed when it scrolls into view -->
<article data-amk="fade-up">Always readable.</article>
```

The classic script exposes `window.A11yMotionKit` and starts automatically. Add `data-amk-manual` to the script tag if you want to call `A11yMotionKit.init()` yourself.

### ES module

```js
import A11yMotionKit from "./src/a11y-motion-kit.js";
import "./src/a11y-motion-kit.css";

A11yMotionKit.init();
```

The ES module also starts automatically in the browser. Set `window.AMK_MANUAL = true` before it loads to opt out.

### CDN

After a tagged release, you can load the files from jsDelivr:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/coreymcdaniel/a11y-motion-kit@main/src/a11y-motion-kit.css">
<script src="https://cdn.jsdelivr.net/gh/coreymcdaniel/a11y-motion-kit@main/src/a11y-motion-kit.global.js" defer></script>
```

Pin a tag instead of `main` once one exists, so updates do not change your site unexpectedly.

## Presets

| Preset | Load-time classes | Scroll reveal | What it does |
| --- | --- | --- | --- |
| Fade up | `amk-enter amk-fade-up` | `data-amk="fade-up"` | Fades in while rising by `--amk-distance`. Default for an empty `data-amk`. |
| Fade in | `amk-enter amk-fade-in` | `data-amk="fade-in"` | Opacity only, no movement. |
| Scale in | `amk-enter amk-scale-in` | `data-amk="scale-in"` | Fades in while growing from `--amk-scale`. |
| Slide from start | `amk-enter amk-slide-start` | `data-amk="slide-start"` | Slides in from the inline start edge. Flips in right-to-left layouts. |
| Slide from end | `amk-enter amk-slide-end` | `data-amk="slide-end"` | Slides in from the inline end edge. |
| Lift | `amk-lift` | — | Raises the element slightly on hover. |
| Glow | `amk-glow` | — | A steady soft glow. |
| Glow on hover | `amk-glow-hover` | — | Glows on hover, and when something inside has focus. |
| Ambient | `amk-ambient` | — | A soft wash of light behind the element. |
| Focus ring | `amk-focus` | — | A crisp `:focus-visible` ring that is never animated. |

### Stagger

Put `data-amk-stagger` on a parent to delay each `[data-amk]` child by `--amk-stagger`. For load-time entrances, put `amk-stagger` on the parent (up to 12 children), or set `--amk-i` on each element.

```html
<div data-amk-stagger>
  <article data-amk="fade-up">One</article>
  <article data-amk="fade-up">Two</article>
  <article data-amk="fade-up" data-amk-delay="150">Three, plus 150 ms</article>
</div>
```

- `data-amk-order="2"` sets an element's stagger index directly.
- `data-amk-delay="150"` adds a delay in milliseconds.

## CSS custom properties

| Token | Default | Purpose |
| --- | --- | --- |
| `--amk-duration` | `600ms` | Entrance and reveal duration. |
| `--amk-duration-fast` | `180ms` | Hover, lift, and glow transitions. |
| `--amk-easing` | `cubic-bezier(0.22, 1, 0.36, 1)` | Easing for entrances. |
| `--amk-distance` | `24px` | Travel distance for fade-up and slides. |
| `--amk-scale` | `0.94` | Starting scale for scale-in. |
| `--amk-stagger` | `90ms` | Delay between staggered items. |
| `--amk-delay` | `0ms` | Extra delay for one element. |
| `--amk-lift` | `4px` | Hover lift distance. |
| `--amk-glow-color` | `#c084fc` | Main glow color. |
| `--amk-glow-color-alt` | `#22d3ee` | Secondary glow color. |
| `--amk-glow-size` | `28px` | Glow blur radius. |
| `--amk-focus-color` | `#a5f3fc` | Focus ring color. |
| `--amk-focus-width` | `3px` | Focus ring thickness. |
| `--amk-focus-offset` | `3px` | Space between the element and the ring. |
| `--amk-focus-gap-color` | `#05040c` | Color of the gap behind the ring. Match it to your background. |

Override any token on `:root` or on a single element.

## JavaScript API

| Method | Description |
| --- | --- |
| `init(options)` | Finds `[data-amk]` elements and reveals them as they enter the viewport. Options: `root`, `scrollRoot`, `rootMargin`, `threshold`, `failsafeMs`. |
| `refresh(scope)` | Observes `[data-amk]` elements added after `init`. |
| `replay(scope)` | Replays reveals for elements on screen. Off-screen elements reveal again when they scroll into view. |
| `revealAll()` | Reveals every observed element immediately. |
| `setMotionPreference(pref)` | `"system"`, `"full"`, or `"reduced"`. Sets `data-motion` on `<html>`. |
| `getMotionPreference()` | Returns the current preference. |
| `isReducedMotion()` | `true` when movement is currently off, including the system preference. |
| `destroy()` | Disconnects the observer, removes listeners, and removes classes and attributes the helper added. |

The root element also receives `data-amk-motion="reduced"` or `data-amk-motion="full"` for the effective state, and dispatches an `amk:motionchange` event when that state changes.

```js
A11yMotionKit.setMotionPreference("reduced");
A11yMotionKit.replay();
```

## Accessibility guarantees

- **Reduced motion.** When the system prefers reduced motion, or `<html data-motion="reduced">` is set, entrances and reveals do not move or fade, hover lift is removed, and every element stays fully visible. `data-motion="full"` is an explicit opt-in that plays animations even if the system asks for reduced motion.
- **No hidden-content traps.** `[data-amk]` elements are visible by default. They are hidden only while `<html>` has `amk-ready`, which the helper adds only when `IntersectionObserver` is available. Without JavaScript, content stays visible.
- **Failsafe.** If the observer does not report, on-screen elements are revealed after a short delay (`failsafeMs`, default 2500).
- **Focus.** `.amk-focus:focus-visible` draws a solid ring. Reduced-motion rules do not remove or animate it.
- **Print.** Printed pages show every element.

## Bundle size

| File | Size | Gzip | Gzip, minified |
| --- | --- | --- | --- |
| `src/a11y-motion-kit.css` | 8.3 KB | 2.0 KB | 1.3 KB |
| `src/a11y-motion-kit.js` | 10.6 KB | 3.0 KB | 2.0 KB |
| `src/a11y-motion-kit.global.js` | 10.6 KB | 3.0 KB | 2.0 KB |

No runtime dependencies. Run `npm run size` to print the current sizes.

## Tests

```sh
npm test
```

The tests use `node --test` and check the JavaScript API, reduced-motion handling, CSS tokens and media queries, and that hidden states are gated so content cannot get stuck invisible.

## Browser support

Modern browsers with CSS custom properties and `IntersectionObserver` (Chrome, Edge, Firefox, Safari). Older browsers simply show the content without scroll-reveal hiding. Glow presets use `color-mix()`, which is supported in current browsers; without it, the glow shadow is skipped and the rest of the styles still apply.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Corey McDaniel · [coreymcdaniel.com](https://coreymcdaniel.com)
