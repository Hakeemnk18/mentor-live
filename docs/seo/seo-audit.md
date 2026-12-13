# SEO and performance audit — Mentor Live

Date: 2026-12-13

## Fixed
- **Every page had the home page canonical and description.** Each route now sets its own canonical URL and meta description (`frontend/src/shared/seo/useRouteSeo.ts`).
- **All public pages loaded in one bundle.** Only the home page is eager now; the rest are lazy-loaded.
- **Unknown URLs returned an indexable page.** The 404 page now sends `noindex`.
- **Invite links were indexable.** `/join/*` now sends `noindex, follow`.
- **Sitemap missing pages.** `/faculty` and `/chapters` added.

## Still open (needs a decision)
1. **Tutor and chapter pages have no real URLs.** Details are passed in router state, so every tutor profile is `/faculty-details` and can't be indexed, shared or refreshed. Fix: routes like `/faculty/:id` and `/chapters/:id`, plus a backend lookup by id.
2. **Pages are empty until JavaScript runs.** Google renders JavaScript, but AI crawlers and link previews often don't. Fix: prerender the public pages, or move them to a framework that renders on the server.
3. **Blog posts are not in the sitemap.** The sitemap is a static file. Generate it from the backend.
4. **Social tags are the same on every page.** `og:title` and `og:description` are set once in `index.html`. Set them per page like the description.
5. **The app waits for the login check before showing anything.** `App.tsx` shows the loader until `useAuthUser` finishes, for every visitor. Public pages could render while it loads.
6. **Main bundle is still 569 kB (180 kB gzipped).** Candidates: Cloudinary, React Query, and the admin code in the shared bundle.
