
# React Scroll Reveal Example

This example demonstrates how to use A11y Motion Kit with React through the `useScrollReveal` hook.

## Requirements

- React
- A11y Motion Kit source files

No additional animation dependencies are required.

## Setup

Import the A11y Motion Kit stylesheet once in your application entry file:

```js
import "./src/a11y-motion-kit.css";
```

Import the hook into your React component:

```jsx
import { useScrollReveal } from "./useScrollReveal.js";
```

## Usage

Attach the returned ref to a container. Add `data-amk` to the elements that should be revealed when they enter the viewport.

```jsx
import { useScrollReveal } from "./useScrollReveal.js";

function App() {
  const containerRef = useScrollReveal();

  return (
    <main ref={containerRef}>
      <h2 data-amk>Welcome</h2>
      <p data-amk>
        This content appears when you scroll.
      </p>
    </main>
  );
}

export default App;
```

## Accessibility

- Respects the user's `prefers-reduced-motion` setting through the library's existing accessibility support.
- Content remains visible when the motion helper is not initialized or IntersectionObserver is unavailable.
- The example uses the existing shared library instance and does not destroy it when a component unmounts.

## Notes

- Import the stylesheet only once in your application.
- Use `data-amk` on the elements you want to reveal.
- The hook registers reveal elements inside its container.
