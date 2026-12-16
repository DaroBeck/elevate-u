"use server";

import { sendEmail } from "@/lib/email";

export type TuitionRequestResult = { ok: true } | { ok: false; error: string };

const field = (data: FormData, name: string, max: number) => String(data.get(name) ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max);

export async function submitTuitionRequest(formData: FormData): Promise<TuitionRequestResult> {
  // A hidden field people never see; bots that fill it are ignored.
  if (field(formData, "website", 200)) return { ok: true };
  const name = field(formData, "name", 80);
  const email = field(formData, "email", 120);
  const who = field(formData, "who", 20) === "parent" ? "Parent or carer" : "Student";
  const course = field(formData, "course", 120);
  const help = field(formData, "help", 1500);
  const format = field(formData, "format", 30);
  const times = field(formData, "times", 300);
  if (!name || !email || !course || !help) return { ok: false, error: "Please fill in your name, email, subject and what you’d like help with." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Please check your email address." };
  const result = await sendEmail({
    subject: `Tuition request: ${course}`,
    text: [`From: ${name} (${email}), ${who.toLowerCase()}`, `Course: ${course}`, `Format: ${format || "No preference"}`, `Availability: ${times || "Not given"}`, "", help].join("\n"),
    replyTo: email,
  });
  if (!result.sent) return { ok: false, error: "Tuition requests can’t be sent just yet. Please try again soon." };
  return { ok: true };
}
