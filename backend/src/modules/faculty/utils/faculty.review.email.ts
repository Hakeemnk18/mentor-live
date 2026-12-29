/** Emails sent to a tutor when admin reviews their sign-up request. Plain text. */

export const facultyApprovedEmail = (name: string, setPasswordUrl: string | null) => ({
  subject: "Your Mentor Live profile is approved",
  text: setPasswordUrl
    ? `Hi ${name},\n\n` +
      `Your tutor profile has been approved.\n\n` +
      `Set your password to log in and manage your profile. The link works for 24 hours and only once:\n` +
      `${setPasswordUrl}\n\n` +
      `Thank you for joining us.\n\nMentor Live`
    : `Hi ${name},\n\n` +
      `Your tutor profile has been approved and is now live on Mentor Live.\n\n` +
      `Thank you for joining us.\n\nMentor Live`,
});

export const profileChangeApprovedEmail = (name: string) => ({
  subject: "Your Mentor Live profile change is approved",
  text:
    `Hi ${name},\n\n` +
    `The subject, fee or class time change you asked for has been approved and is now live.\n\n` +
    `Mentor Live`,
});

export const profileChangeRejectedEmail = (name: string, reason: string) => ({
  subject: "Your Mentor Live profile change was not approved",
  text:
    `Hi ${name},\n\n` +
    `We could not approve the change you asked for. Your subjects, fees and class times stay as they are.\n\n` +
    `Reason: ${reason}\n\nMentor Live`,
});

export const facultyRejectedEmail = (name: string, reason: string, applyUrl: string) => ({
  subject: "Your Mentor Live application needs changes",
  text:
    `Hi ${name},\n\n` +
    `Thank you for applying to teach on Mentor Live. We could not approve your profile yet.\n\n` +
    `Reason: ${reason}\n\n` +
    `Please correct the details and apply again here:\n${applyUrl}\n\nMentor Live`,
});
