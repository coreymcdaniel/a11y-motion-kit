# Contributing

Thanks for your interest in a11y-motion-kit. Small, focused changes are the easiest to review.

## Getting started

1. Fork the repository and clone your fork.
2. Open `index.html` in a browser, or serve the folder locally:

   ```sh
   python3 -m http.server 8000
   ```

3. Run the tests before you open a pull request:

   ```sh
   npm test
   ```

   The tests use the Node.js built-in test runner (Node 18 or newer). There are no packages to install.

## Guidelines

- Keep the library tiny and free of runtime dependencies.
- Content must stay visible when JavaScript is off, when `IntersectionObserver` is missing, and when motion is reduced.
- Do not animate, hide, or remove keyboard focus indicators.
- Respect `prefers-reduced-motion`, and keep the `[data-motion="reduced"]` override working.
- If you change the library behavior, add or update a test in `test/`.
- If you change the public API, update the README.

## Reporting problems

Please open an issue with a short description, the browser and version, and a minimal example if you can. If the problem is about motion or focus, mention whether reduced motion was enabled.
