import { useLayoutEffect, useRef, type RefObject } from "react";

/**
 * When a view changes inside the same route (a wizard step, or a success screen that replaces a form),
 * the browser keeps the old scroll position, so the new view can open at the bottom.
 * This brings the top of `ref` into view whenever `key` changes. It skips the first render,
 * so the page still opens where the browser puts it.
 */
export function useScrollToTopOnChange(ref: RefObject<HTMLElement | null>, key: string | number) {
  const mounted = useRef(false);

  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    // only the key matters: the ref never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
