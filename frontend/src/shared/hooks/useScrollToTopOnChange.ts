import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * When a view changes inside the same route (a wizard step, or a success screen that replaces a form),
 * the browser keeps the old scroll position, so the new view can open at the bottom.
 * This puts the top of `ref` in view whenever `key` changes, before the browser paints, so nothing is
 * seen moving. When the top is already on screen nothing scrolls. It skips the first render.
 */
export function useScrollToTopOnChange(ref: RefObject<HTMLElement | null>, key: string | number) {
  const mounted = useRef(false);

  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const el = ref.current;
    if (!el) return;
    // the scroll margin is the space kept for the fixed site header
    const visibleFrom = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    if (el.getBoundingClientRect().top >= visibleFrom) return;
    el.scrollIntoView({ block: "start", behavior: "instant" });
    // only the key matters: the ref never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
