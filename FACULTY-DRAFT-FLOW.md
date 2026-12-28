# Faculty Draft and Creation Flow

## Why
- Long form, so tutors and admin can save and come back later.
- Only the final Submit needs complete data.
- Email and phone are unique, so one person cannot have two records.

## Status values
- **draft**: saved, not finished. Only admin can see it.
- **pending**: tutor submitted, waiting for admin review.
- **approved**: live. Shown on the public site.
- **rejected**: admin said no. Tutor can edit and re-apply.

## Public tutor sign-up flow
1. Tutor enters email and WhatsApp number.
2. Tutor verifies the number with an OTP (required). On success the phone and email are saved on the draft at once, and the form opens at Profile.
3. Tutor fills the steps: Profile, Photo, Subjects and fees, Class times.
4. **Save draft** keeps the work as a draft. It shows from the Profile step on, not on the contact step. **Next** saves and moves on. **Back** does not save.
5. If a save fails, the tutor stays on the step and sees an error.
6. Drafts can be resumed: enter the same number, verify the OTP, and continue from the last step.
7. **Submit** runs full validation and changes the status from draft to **pending**.
8. Admin approves or rejects.
   - Approve: status becomes **approved** and the tutor login is created.
   - Reject: status becomes **rejected** with a reason.

## Re-apply after rejection
- The same record is edited. No new record is created.
- Status goes back to **pending** (or **draft** while being filled in).
- Email can be changed when the new email is free. Phone changes need a new OTP and go through the same checks.
- Past rejection reasons are kept on the record.

## Admin creation flow
1. Admin opens Add Faculty.
2. Admin enters email and WhatsApp number. Format is checked. **No OTP.**
3. Same steps and the same Save, Back and Next buttons as the public form.
4. **Save** keeps the work as a draft.
5. **Submit** runs full validation and creates the faculty as **approved**.
6. On Submit, admin can tick **Create tutor login**. The login is created only when ticked.

## Rules
- Email and phone are unique across all faculty records (drafts, pending, approved, rejected and inactive). One record per person. Login accounts are not checked when someone applies.
- Records with no phone or email (old admin entries) are not checked.
- Drafts never appear on public pages.
- Drafts not updated for **30 days** are deleted by a daily job. This frees their phone and email. Inactive records are kept.
- On approval, a tutor login that already has the email is reused or relinked when its faculty record is gone. Approval is refused only when the login belongs to another live faculty.
- Only the final Submit enforces full validation.
- Admin list has a status filter: Draft, Pending, Approved, Rejected, All.

## Current data check
- Checked the `faculties` collection: 6 records, no duplicate phone or email, and none has a phone yet.
- The unique index can be added safely.
