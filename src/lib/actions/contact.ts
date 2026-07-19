"use server";

import { sendEmail } from "@/lib/email";

export type SubmitContactResult = { ok: true } | { ok: false; error: string };

export async function submitContactMessage(
  formData: FormData,
): Promise<SubmitContactResult> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name || !email || !message) {
    return { ok: false, error: "Please fill in your name, email and message." };
  }

  await sendEmail({
    subject: `New contact form message from ${name}`,
    text: `${message}\n\n— ${name} (${email})`,
    replyTo: email,
  });

  return { ok: true };
}
