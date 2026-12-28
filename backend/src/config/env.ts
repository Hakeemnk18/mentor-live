import dotenv from "dotenv";

dotenv.config(); 

export const env = {
  PORT: process.env.PORT,
  MONGO_URI: process.env.MONGO_URI as string,
  FRONTEND_URL: process.env.FRONTEND_URL,
  /** "console" (default) prints student notifications; "whatsapp" sends them through Twilio */
  NOTIFICATION_CHANNEL: process.env.NOTIFICATION_CHANNEL ?? "console",
  /** Resend API key. Never log it. */
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  /** Sender shown to tutors. The domain must be verified in Resend. */
  EMAIL_FROM: process.env.EMAIL_FROM ?? "Mentor Live <noreply@mentorlive.in>",
};