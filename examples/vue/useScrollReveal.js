
import { ref, onMounted, onUpdated } from "vue";
import A11yMotionKit from "../../src/a11y-motion-kit.js";

/**
 * Vue composable for registering elements with A11y Motion Kit.
 *
 * Attach the returned ref to a container.
 * Elements inside the container with data-amk will be observed.
 *
 * @returns {import("vue").Ref<HTMLElement | null>} Container ref
 */
export function useScrollReveal() {
  const containerRef = ref(null);

  onMounted(() => {
    const container = containerRef.value;

    if (!container) return;

    // Initialize the shared motion kit.
    A11yMotionKit.init();

    // Register reveal elements inside the container.
    A11yMotionKit.refresh(container);
  });

  onUpdated(() => {
    const container = containerRef.value;

    if (!container) return;

    // Register elements added during component updates.
    A11yMotionKit.refresh(container);
  });

  return containerRef;
}
