import { useEffect } from "react";

/**
 * Sets the browser tab / search result title, e.g. "Blogs | Mentor Live".
 * Pass an empty value while data is loading to keep the current title.
 */
export const usePageTitle = (title?: string | null) => {
  useEffect(() => {
    if (!title) return;
    const previous = document.title;
    document.title = `${title} | Mentor Live`;
    return () => {
      document.title = previous;
    };
  }, [title]);
};
