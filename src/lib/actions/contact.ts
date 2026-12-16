"use server";

import { sendEmail } from "@/lib/email";
import { parseContactMessage } from "@/lib/publicSupport";

export type SubmitContactResult = { ok: true } | { ok: false; error: string };

export async function submitContactMessage(formData: FormData): Promise<SubmitContactResult> {
  if (!(formData instanceof FormData)) return { ok: false, error: "Your message could not be read." };
  const data = parseContactMessage(formData);
  if (!data) return { ok: false, error: "Enter a valid reply email and a message of 8 to 2,500 characters." };
  const { name, email, message } = data;
  try {
    const result = await sendEmail({
      subject: "New ElevateU contact message",
      text: message + (name ? "\n\nFrom: " + name : ""),
      replyTo: email,
    });
    if (result.sent) return { ok: true };
  } catch { /* Do not log private form contents or expose provider errors. */ }
  return { ok: false, error: "Your message wasn’t sent. Please keep a copy and try again later." };
}
