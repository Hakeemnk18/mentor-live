import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE_URL = "https://mentorlive.in";

const DEFAULT_DESCRIPTION =
  "Book expert online tutors for school classes — live one-on-one classes, or share a tutor with up to 5 friends and split the fee. CBSE, ICSE and State syllabus.";

/** Meta description per public page. Keep each one unique. */
const DESCRIPTIONS: Record<string, string> = {
  "/": DEFAULT_DESCRIPTION,
  "/book-tutor": "Book a live online tutor for school classes — one-on-one, or a small group that splits the fee. CBSE, ICSE and State syllabus.",
  "/book-demo": "Book a demo class with a Mentor Live tutor. Choose your syllabus, class and subject, and we'll contact you to fix a time.",
  "/faculty": "Browse expert online tutors for school subjects and classes. Live classes with Mentor Live.",
  "/chapters": "Browse school chapters by class and subject, then book a tutor for any topic with Mentor Live.",
  "/blogs": "Study tips, learning guides and updates from Mentor Live tutors.",
  "/privacy-policy": "How Mentor Live collects, uses and protects your personal information.",
  "/terms-of-service": "Terms of service for booking and attending classes on Mentor Live.",
};

const upsertTag = (
  selector: string,
  create: () => HTMLElement,
  apply: (el: HTMLElement) => void,
) => {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  apply(el);
};

/**
 * Sets the meta description, canonical URL and og:url for the current route.
 * Without this, every page would point its canonical at the home page.
 */
export const useRouteSeo = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : "/";
    const url = `${SITE_URL}${path === "/" ? "/" : path}`;
    const description = DESCRIPTIONS[path] ?? DEFAULT_DESCRIPTION;

    upsertTag(
      'meta[name="description"]',
      () => {
        const meta = document.createElement("meta");
        meta.name = "description";
        return meta;
      },
      (el) => el.setAttribute("content", description),
    );

    upsertTag(
      'link[rel="canonical"]',
      () => {
        const link = document.createElement("link");
        link.rel = "canonical";
        return link;
      },
      (el) => el.setAttribute("href", url),
    );

    upsertTag(
      'meta[property="og:url"]',
      () => {
        const meta = document.createElement("meta");
        meta.setAttribute("property", "og:url");
        return meta;
      },
      (el) => el.setAttribute("content", url),
    );

    // Invite links (/join/:slotId) are personal and shouldn't be indexed
    const existingRobots = document.head.querySelector('meta[name="robots"]');
    if (path.startsWith("/join/")) {
      upsertTag(
        'meta[name="robots"]',
        () => {
          const meta = document.createElement("meta");
          meta.name = "robots";
          return meta;
        },
        (el) => el.setAttribute("content", "noindex, follow"),
      );
    } else if (existingRobots?.getAttribute("content") === "noindex, follow") {
      existingRobots.remove();
    }
  }, [pathname]);
};
