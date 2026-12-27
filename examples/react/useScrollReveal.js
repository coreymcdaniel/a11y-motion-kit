
import { useEffect, useRef } from "react";
import A11yMotionKit from "../../src/a11y-motion-kit.js";

/**
 * React hook for registering an element with A11y Motion Kit.
 *
 * Attach the returned ref to a container.
 * Elements inside the container with data-amk will be observed.
 *
 * @returns {import("react").RefObject<HTMLElement>} Element ref
 */
export function useScrollReveal() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    // Initialize the shared library. Repeated calls are safe.
    A11yMotionKit.init();

    // Register reveal elements inside this container.
    A11yMotionKit.refresh(container);

    // Do not destroy the shared library on component unmount.
  });

  return containerRef;
}
