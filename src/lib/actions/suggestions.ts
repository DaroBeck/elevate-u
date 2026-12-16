"use server";

import { sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export type SubmitSuggestionResult = { ok: true } | { ok: false; error: string };

export async function submitSuggestion(formData: FormData): Promise<SubmitSuggestionResult> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!message) {
    return { ok: false, error: "Please write a suggestion before submitting." };
  }

  try {
    await prisma.suggestion.create({
      data: {
        name: name || null,
        email: email || null,
        message,
      },
    });
  } catch {
    return {
      ok: false,
      error: "Something went wrong saving your suggestion. Please try again.",
    };
  }

  await sendEmail({
    subject: `New suggestion from ${name || "an anonymous visitor"}`,
    text: `${message}\n\n— ${name || "Anonymous"}${email ? ` (${email})` : ""}`,
    replyTo: email || undefined,
  });

  return { ok: true };
}

export async function suggestQualification(formData: FormData): Promise<SubmitSuggestionResult> {
  const qualification = String(formData.get("qualification") ?? "").trim();
  const rationale = String(formData.get("rationale") ?? "").trim();
  if (qualification.length < 2 || qualification.length > 120 || rationale.length < 3 || rationale.length > 500) {
    return { ok: false, error: "Enter a qualification name and a short reason (up to 500 characters)." };
  }
  try {
    await prisma.suggestion.create({ data: { message: `Qualification suggestion: ${qualification}\n\nReason: ${rationale}` } });
    return { ok: true };
  } catch {
    return { ok: false, error: "Your suggestion couldn’t be saved. Keep a copy and try again later." };
  }
}
