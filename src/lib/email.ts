import { Resend } from "resend";

// Same pattern as isClerkConfigured — the app must keep working before a
// real email provider is wired up. RESEND_API_KEY and SUGGESTIONS_EMAIL are
// placeholders until real values are added to .env.
export const isEmailConfigured = Boolean(
  process.env.RESEND_API_KEY && process.env.SUGGESTIONS_EMAIL,
);

const resend = isEmailConfigured ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendEmail({
  subject,
  text,
  replyTo,
}: {
  subject: string;
  text: string;
  replyTo?: string;
}): Promise<{ sent: boolean }> {
  if (!resend) {
    console.log(`[email not configured] Would send: "${subject}"\n${text}`);
    return { sent: false };
  }

  await resend.emails.send({
    from: "ElevateU <onboarding@resend.dev>",
    to: process.env.SUGGESTIONS_EMAIL!,
    subject,
    text,
    ...(replyTo ? { replyTo } : {}),
  });
  return { sent: true };
}
