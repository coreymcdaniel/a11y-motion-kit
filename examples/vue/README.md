
# Vue Scroll Reveal Example

This example demonstrates how to use A11y Motion Kit with Vue through the `useScrollReveal` composable.

## Requirements

- Vue 3
- A11y Motion Kit source files

No additional animation dependencies are required.

## Setup

Import the A11y Motion Kit stylesheet once in your application entry file:

```js
import "./src/a11y-motion-kit.css";
```

Import the composable into your Vue component:

```js
import { useScrollReveal } from "./useScrollReveal.js";
```

## Usage

Call the composable inside the component's setup function. Attach the returned ref to a container and add `data-amk` to the elements you want to reveal.

```vue
<script setup>
import { useScrollReveal } from "./useScrollReveal.js";

const containerRef = useScrollReveal();
</script>

<template>
  <main ref="containerRef">
    <h2 data-amk>Welcome</h2>
    <p data-amk>
      This content appears when you scroll.
    </p>
  </main>
</template>
```

## Accessibility

- Respects the user's `prefers-reduced-motion` setting through the library's existing accessibility support.
- Content remains visible when JavaScript is disabled or IntersectionObserver is unavailable.
- Uses the existing shared library instance and does not destroy it when a component is unmounted.

## Notes

- Import the stylesheet only once in your application.
- Use `data-amk` on the elements you want to reveal.
- The composable registers reveal elements inside its container.
- Call the composable from within Vue's setup function.
