import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// The browser would restore an old position by itself, often while the page is still short and loading.
window.history.scrollRestoration = "manual";

/** Scroll position of each visited history entry. Kept in memory, so a refresh always starts at the top. */
const positions = new Map<string, number>();

/**
 * Where every page opens, for the site and the admin (mounted once in App):
 * - a new page or a refresh opens at the top
 * - Back / Forward returns to the earlier position, or to the top if the page is still too short for it
 * - a link with a #section opens at that section
 * It runs before the browser paints, so the page is never seen moving.
 */
export default function ScrollManager() {
  const { key, hash } = useLocation();
  const type = useNavigationType();
  const current = useRef(key);

  useEffect(() => {
    const save = () => positions.set(current.current, window.scrollY);
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, []);

  useLayoutEffect(() => {
    current.current = key;
    const saved = type === "POP" ? positions.get(key) : undefined;
    const section = hash && saved === undefined ? document.getElementById(hash.slice(1)) : null;
    if (section) {
      section.scrollIntoView({ block: "start", behavior: "instant" });
      return;
    }
    const lowest = document.documentElement.scrollHeight - window.innerHeight;
    const top = saved !== undefined && saved <= lowest ? saved : 0;
    window.scrollTo({ top, behavior: "instant" });
  }, [key, hash, type]);

  return null;
}
