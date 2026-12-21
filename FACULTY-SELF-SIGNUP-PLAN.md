# Faculty self-signup with admin verification: plan

**Status:** agreed flow (see `FACULTY-SIGNUP-FLOW.pdf`), nothing implemented yet · **Written:** 20 December 2026 · **Revised:** 21 December 2026 to match the agreed flow

The agreed flow in `FACULTY-SIGNUP-FLOW.pdf` is the source of truth. Where this plan and the PDF differed, the PDF won, and the decisions below are updated to match.

## 1. Goal

Today only an admin can create a faculty (tutor) profile, from `/admin/faculty`. The new flow:

1. Tutor opens **one public page**, `mentorlive.in/join-as-faculty` (from the website button or a shared link), and passes a robot check.
2. Tutor fills in the profile form (name, qualifications, description, phone, email, photo, subjects with fee, days and times) and reviews a summary.
3. Tutor proves the phone number with a **6-digit WhatsApp code** (valid 5 minutes, blocked after 5 wrong tries).
4. Application is saved as **pending**. It is not visible on the site and cannot be booked.
5. Admin **approves** (tutor becomes live) or **rejects** (with a reason; tutor can correct and apply again).
6. On approval the tutor gets an **email** with a "Set your password" link (valid 24 hours, password at least 8 characters).
7. Tutor logs in with email and password and sees **only their own profile**.
8. Tutor edits their profile. Small changes go live at once; subject, fee and time changes wait for admin approval, and the old version stays live until then.

## 2. How it works today (what we build on)

| Part | Today | Relevance |
|---|---|---|
| Faculty creation | `POST /faculty`, admin only. `CreateFacultyUseCase` validates subjects, chapters, time slots, featured cap | Reuse these validators for the public form |
| Faculty document | `faculty.schema.ts`: `isDeleted`, `isFeatured`. **No status field** | We add a status field |
| Public reads | Listing, featured, public profile, chapter, slot and booking reads all filter on `isDeleted: false` only (about 11 query sites in `faculty.repository.ts`, plus `share.service.ts`) | **Every public read must also filter on status.** This is the main risk |
| Roles | `admin`, `user`, `salesPerson`. Tutors have **no login** and no role | We add a `faculty` role (decision A) |
| WhatsApp messages | **Already built.** Twilio WhatsApp channel (`notification.service.ts`, enabled with `NOTIFICATION_CHANNEL=whatsapp`) with approved templates: `booking_received`, `booking_confirmed`, `pool_joined` (alert to other pool students), `pool_full`. Templates are wording in `notification.templates.ts` | Reuse the channel. The faculty phone code needs a **new approved WhatsApp template** (Meta approval), added the same way |
| Phone OTP | `OtpService` (`otp.service.ts`). **Problems:** `generateOtp()` always returns `111111` (marked "testing only"), and the `sendOtp` call is commented out in `send.otp.use-case.ts` and `resend.otp.use-case.ts`. `sendOtp` sends **SMS** via Twilio, not WhatsApp | **Must fix before reuse**, and it affects the live user OTP too. See section 5 |
| Rate limiting | `express-rate-limit` in `config/rate.limit.ts`, used by booking | Reuse for the public endpoints |
| Image upload | `GET /media/cloudinary/signature` has **no auth**, so anyone can get an upload signature today | **Pre-existing weakness.** Must be fixed before a public upload form exists |
| Demo class | Not checked yet whether `faculty` has a demo-class field | Confirm; the PDF lists it as editable |

## 3. Decisions

Decisions marked **agreed** come from the PDF. Decisions marked **proposed** still need a yes from the team.

**A. Tutor login. Agreed: yes, email and password.**
- New role `faculty`, linked to one faculty profile. A tutor sees and edits only their own profile.
- Tutors cannot change their own status, featured flag, or anything in admin pages.
- An admin block on the account takes effect at once (check the blocked flag on every request, not only at login).
- Open question: password reset ("forgot password"). Not in the PDF. Proposed: same email link flow, 24 hours.

**B. Sign-up link. Agreed: one public page, `/join-as-faculty`, with a robot check.**
- Replaces the per-tutor invite idea. Anyone can start an application, so spam control comes from the robot check, rate limits, the WhatsApp code and admin review.
- Proposed robot check: Cloudflare Turnstile or similar (a free, privacy-friendly option).

**C. Who sets the fee. Proposed: the tutor enters a fee per subject; admin can change it during review.**
- The PDF has the tutor entering the fee, so this matches. Admin keeps the final say during review.

**D. New subjects. Proposed: no.** Tutors pick from existing subjects. New subjects go through admin, as today. The PDF does not say either way, so confirm.

**E. Edits after approval. Agreed.**
- Live at once: description, qualifications, demo class, photo.
- Wait for approval: adding or removing a subject, changing a fee, changing class days or times.
- While waiting, the tutor sees "Waiting for admin approval". The old version stays live. A rejected change shows the reason.

**F. Times. Proposed: tutor picks days and times on the form,** using the day-slots model (`DAY-SLOTS-PLAN.md`). Admin can adjust during review.

## 4. Design

### 4.1 Data

**Faculty document** (`faculty.schema.ts`):
- `status`: `"pending" | "approved" | "rejected"`. Default `"approved"`, so existing faculties stay public with no data change. Migration: set `approved` on all docs where `status` does not exist.
- `submittedAt`, `reviewedAt`, `reviewedBy`, `rejectionReason`.
- `contactPhone` (verified, never public), `contactEmail` (never public).
- `pendingChanges`: snapshot of an edit that needs approval (decision E). Live fields stay untouched until approval, and the change's status is `pending` or `rejected`.
- `userId`: link to the tutor's login account.

**User** (`role: "faculty"`): email, password hash, `blocked`, `faculty` reference. Password set through the email link only.

**Phone verification**: a new WhatsApp code sent through the existing Twilio WhatsApp service with a new approved template (for example `faculty_signup_code`). Store the code hashed, expiry 5 minutes, attempt counter (block at 5), new code only on request. Generate a random code, not `111111`.

**Set-password token**: random, stored hashed, 24-hour expiry, single use.

### 4.2 Public flow (no login until approval)

1. `GET /join-as-faculty`: the page. Robot check is required before the form can post.
2. `POST /faculty-applications/otp`: send a WhatsApp code to the phone (rate limited per IP and per phone).
3. `POST /faculty-applications/otp/verify`: check the code. Five wrong tries block it.
4. `POST /faculty-applications`: creates the faculty with `status: "pending"` and its slots, reusing validators from `CreateFacultyUseCase`. Requires a verified phone and a robot-check token. Returns the "Thank you, our team will review" message.
5. Rejected applicants can correct and resubmit (`PUT /faculty-applications/:id`, only while `rejected`), which sets the status back to `pending`.

**Photo upload:** the signature endpoint for the public form is bound to an active sign-up session (verified phone) and a folder, with image type and size limits. Admin and other routes keep their auth.

### 4.3 Approval and login

1. Admin approves: `status = approved`, `reviewedAt`, `reviewedBy`. The faculty goes live and slots become bookable. A `faculty` user is created and an email with the set-password link is sent.
2. Tutor sets password: `POST /auth/set-password` with the token. Password at least 8 characters.
3. Tutor logs in with email and password. Login attempts are rate limited. After login the tutor goes to `/manage-profile`.
4. Admin rejects: `status = rejected`, reason saved, email sent with the reason and how to re-apply.

### 4.4 Tutor profile management

- `GET /my-faculty`: own profile, status, any pending change and its state.
- `PUT /my-faculty`: applies live fields directly. Any change to subjects, fees or times goes into `pendingChanges` and sets the admin queue.
- Admin approves a change: copy `pendingChanges` into the live fields. Rejects: save reason, clear pending.

### 4.5 Admin flow

- A new **Faculty requests** tab in the admin panel (next to the existing faculty table). It lists **all** requests with a status filter (pending, approved, rejected) and a count per status.
- Each row shows name, subjects, phone, submitted date and status. Actions: **Accept** and **Reject** (reason required). Opening a row shows the full submitted profile and photo.
- Accept makes the faculty live. Reject saves the reason and tells the tutor, who can correct and apply again.
- Pending-change queue: shows old vs new values for subjects, fees and times. Approve or reject each.
- Notifications to the admin contact when a new application arrives (email, and WhatsApp if simple to add).

### 4.6 Public visibility rules (the important part)

Every public read adds `status: "approved"`:
- faculty listing, featured list, public profile, chapter and slot details, available slots
- booking creation and confirmation (a pending faculty must not be bookable)
- `share.service.ts` pool summary and the `/join` link
- sitemap and SEO pages (if they list faculty)

Admin reads keep showing all statuses. Put the filter in one repository helper (`publicFacultyFilter()`), and add a test that a pending faculty does not appear on any public endpoint.

### 4.7 Messages

| When | Message | Channel |
|---|---|---|
| Phone check | 6-digit code | WhatsApp (new template, needs approval) |
| Application received | Thank you, we will review it | On screen and email |
| Approved | Set your password (link, 24 hours) | Email |
| Rejected | Reason and how to re-apply | Email |
| Change approved or rejected | Result, reason if rejected | Email |
| Booking received / confirmed, new pool student | Existing WhatsApp templates | WhatsApp (already built) |

**Creation always needs admin approval.** No faculty profile goes live without an admin decision, including profiles the team creates. **Editing is split:** description, qualifications, demo class and photo go live at once; subjects, fees and times wait for admin approval (decision E).

## 5. Security and abuse (must be part of v1)

| Risk | Control |
|---|---|
| Fake or spam applications | Robot check, WhatsApp code, rate limits, admin review before anything is public |
| Fixed OTP `111111` in `OtpService` | Faculty code never uses it. Before any future re-enable of student OTP, remove the fixed code (it is marked "testing only") |
| Code guessing | 5-minute expiry, 5 wrong tries then block, codes hashed, never logged or shown |
| Token guessing or leaking | Long random tokens, stored hashed, expiry, single use. Never in logs |
| Brute-force login | Rate limit login per IP and per email |
| Open Cloudinary signing | Restrict `/media/cloudinary/signature` (currently unauthenticated). Public form gets a scoped signature bound to a verified sign-up session |
| Non-image or huge uploads | Restrict type and size in the signature, validate on submit |
| Tutor editing someone else or their status | Every tutor route is scoped to `req.user.faculty`. Status, featured and admin fields are not accepted from tutors. Tests for both |
| Blocked tutor still in session | Check `blocked` on each request |
| Private data in public responses | Phone, email, review notes never in public responses. Add a test |
| Pending profile through a direct URL (`/faculty/:id`) | Public routes return 404 for non-approved faculty |
| Admin mistakes | `reviewedBy` and `reviewedAt` on every review, and a note on each decision |

## 6. Frontend

- **Public:** `/join-as-faculty` multi-step form: (1) robot check and phone code, (2) profile and photo, (3) subjects and fees, (4) days and times, (5) summary and submit. Then the "Thank you" page.
- **Tutor login:** `/faculty-login`, `/set-password/:token`, and `/manage-profile` (status, own profile, "Waiting for admin approval" notes, rejection reasons).
- **Admin:** "Faculty requests" tab (all requests, status filter, accept and reject), and the pending-change queue for subject, fee and time edits.
- Reuse the shared UI and the cropping modal already used for faculty photos (`ShapeCropModal`).
- Website: "Join as a faculty" button in the header or footer.

## 7. Phases

0. **Faculty WhatsApp code.** Done for the code generator: `OtpService.generateOtp()` now returns a random 6-digit code (fixed `111111` removed). It reuses the existing functions, with no new function. Student booking OTP stays commented out and is not re-enabled. Still open: `sendOtp()` sends SMS through Twilio, so faculty codes need to be sent through the WhatsApp template instead (once approved). Also 5-minute expiry and 5-attempt block.
1. **Backend foundation.** `status` field and migration. Public filter helper on all public reads. Tests that pending faculties are hidden. *(Nothing visible changes yet.)*
2. **Admin review.** Pending tab, review screen, approve and reject, admin notification. Admin can already approve profiles created by admins, so this can ship before the public form.
3. **Public application form.** Robot check, WhatsApp code (needs the WhatsApp provider), submit, scoped upload signature, "Thank you" page.
4. **Tutor login.** `faculty` role, set-password email (needs the email provider), login, block check, password rules and login rate limit, own-profile page.
5. **Edits after approval.** Live vs pending split (decision E), pending-change queue in admin, notes to the tutor.
6. **Hardening.** Restrict `/media/cloudinary/signature`, rate limits, end-to-end checks in a throwaway database (as done for `DAY-SLOTS-PLAN.md`), mobile layout check.

Each phase can be merged on its own. Phase 1 changes no behaviour, so it is the safest starting point.

## 8. Decided for the build (21 December 2026)

1. **Console OTP for now.** The sign-up code is printed to the server console behind a dev flag. Twilio WhatsApp comes later, once the template is approved.
2. **Reapply after rejection.** The rejected applicant opens the same `/join-as-faculty` page, changes something, and submits again. This creates a new pending request linked to the rejected one, so the history stays visible to admin.
3. **Photo uploads need a verified session.** The upload signature for the sign-up form is only issued after the phone code is verified. The open signature endpoint is closed for this route.
4. **Admin tab.** "Faculty requests" lists all requests, filters by status, and has Accept and Reject. Reject requires a reason, which the faculty receives by email.
5. **Email.** Resend is the provider. Until the key is set, emails go through a console implementation of the same email port.

## 9. Still needed

**From the team (external accounts, needed before go-live):**
1. Submit a new WhatsApp template for the faculty sign-up code (Meta approval takes time). WhatsApp Business is already set up through Twilio.
2. **Email: nothing sends email today.** The backend has no mail library, and the user module's "email" wording is not backed by a sender. Proposed: **Resend** (simple HTTPS API, fast, free tier covers early volume, paid tier is cheap). Needs a verified domain for `noreply@mentorlive.in` and an API key. Nodemailer is the alternative, but it needs an SMTP provider anyway, so it adds a step without saving money.
3. Admin contact who gets an alert for each new application.
4. Review time target (proposed: 2 working days).

**Decisions to confirm (proposed defaults above):**
1. Password reset: same email link flow, 24 hours?
2. Tutors can add new subjects? (proposed: no)
3. Admin sets fees or tutor proposes? (proposed: tutor proposes, admin can change)
4. Robot check provider (proposed: Cloudflare Turnstile)?
5. Expected volume of tutors per month, which decides whether review needs filters and a review SLA.
