"use server";

import { Resend } from "resend";
import * as React from "react";
import { PortfolioContactEmail } from "@/emails/portfolio-contact-email";
import { dict } from "@/dictionaries";

export async function sendEmail(formData: FormData): Promise<{ success?: true; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_EMAIL;
  if (!apiKey || !to) return { error: dict.contact.errSend };

  const name = (formData.get("name") as string) || dict.email.anonymous;
  const email = formData.get("email") as string;
  const message = formData.get("message") as string;

  if (!email) return { error: dict.contact.errEmail };
  if (!message || message.length < 13) return { error: dict.contact.errMessage };

  try {
    // Resend reports failures in the result instead of throwing
    const { error } = await new Resend(apiKey).emails.send({
      from: `${dict.email.fromName} <onboarding@resend.dev>`,
      to,
      subject: dict.email.subject.replace("{name}", name),
      react: React.createElement(PortfolioContactEmail, { name, email, message }),
      text: `${dict.email.senderName}: ${name}\n${dict.email.senderEmail}: ${email}\n${dict.email.message}: ${message}`,
    });
    return error ? { error: dict.contact.errSend } : { success: true };
  } catch {
    return { error: dict.contact.errSend };
  }
}
