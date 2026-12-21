# Faculty sign-up: deferred decisions

Status: **deferred** (21 December 2026). The public sign-up works without either item below.
Current choice for both: **keep the simplest option now, change later**.

Related: [FACULTY-SELF-SIGNUP-PLAN.md](FACULTY-SELF-SIGNUP-PLAN.md) (decision 3 in section 8 and decision 4 in section 9 are the originals of these two items).

---

## 1. Robot check (Cloudflare Turnstile)

**What it is:** a free check that stops bots from sending fake sign-ups. The form shows a small box (or nothing, in invisible mode). The browser gets a token, and our server asks Cloudflare whether the token is valid before saving the request.

**Current state:** no robot check. Protection today comes from the phone code (one request per number, code expires, wrong tries block) and the rate limit on the public routes (`facultyApplicationLimiter`, 20 per hour per IP by default).

**Options when we come back to it**

| Option | What the visitor sees | Cost | Effort | Notes |
|---|---|---|---|---|
| A. Keep as is | Nothing extra | Free | None | Fine for a small launch; bots can still send up to 20 requests per IP per hour, and each one needs a real phone code |
| B. Turnstile, invisible | Nothing, unless Cloudflare is suspicious | Free | Small: one site key, one secret key, one server check | Best balance: no friction for tutors |
| C. Turnstile, checkbox | A "I am not a robot" box | Free | Same as B | Use if invisible mode is blocked for some browsers |

**To do when chosen:** create the Turnstile site (needs a Cloudflare account), add the site key to the frontend and the secret to backend env, verify the token in the submit route before the use case runs, and add a test for a missing or wrong token.

---

## 2. Photo upload (Cloudinary)

**What it is:** the faculty photo is uploaded from the browser straight to Cloudinary.

**Current state (unsigned):** the upload uses an **unsigned upload preset** named `faculties`. No secret is needed, so anyone who reads the page code can upload files to our Cloudinary account. The public form uses it the same way the admin form does.

**Risk in plain words:** storage and bandwidth cost, and our account could host unwanted images. The image is not shown publicly until an admin accepts the request, but the file is stored as soon as it is uploaded.

**Options when we come back to it**

| Option | How it works | Protects against | Effort |
|---|---|---|---|
| A. Keep unsigned (current) | Browser uploads with the public preset | Nothing extra | None |
| B. Tighten the preset | In the Cloudinary dashboard: allowed formats (jpg, png, webp), max file size, a folder only for sign-ups, auto-moderation if the plan has it | Non-image and very large files | Low, dashboard only, no code |
| C. Signed upload bound to a verified session (the plan's decision 3) | Backend checks the phone code was verified, then returns a short-lived signature for one upload with a size and type limit. Also close `GET /media/cloudinary/signature` for everyone else | Anonymous uploads, abuse | Medium: one endpoint, a check on the verified session, frontend change to request the signature first |

**Recommendation for later:** do B now (cheap), and C before go-live. Option C is what the plan already says must happen before launch.

**To do when chosen:** if C, close the open signature route in the same change, add a test that an unverified phone gets no signature, and check the Cloudinary preset is not used by the admin form anymore.

---

## Checklist before go-live

- [ ] Robot check decided and built (section 1)
- [ ] Photo upload decided and built (section 2)
- [ ] Faculty WhatsApp code template approved (plan section 9)
- [ ] Email provider set up (plan section 9)
