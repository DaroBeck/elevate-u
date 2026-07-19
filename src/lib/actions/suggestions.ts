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
