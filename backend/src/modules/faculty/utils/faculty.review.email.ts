/** Emails sent to a tutor when admin reviews their sign-up request. Plain text. */

export const facultyApprovedEmail = (name: string) => ({
  subject: "Your Mentor Live profile is approved",
  text:
    `Hi ${name},\n\n` +
    `Your tutor profile has been approved and is now live on Mentor Live.\n\n` +
    `Thank you for joining us.\n\nMentor Live`,
});

export const facultyRejectedEmail = (name: string, reason: string) => ({
  subject: "Your Mentor Live application needs changes",
  text:
    `Hi ${name},\n\n` +
    `Thank you for applying to teach on Mentor Live. We could not approve your profile yet.\n\n` +
    `Reason: ${reason}\n\n` +
    `Please correct the details and apply again.\n\nMentor Live`,
});
