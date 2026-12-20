import "server-only";
import { render, toPlainText } from "@react-email/render";
import { Resend } from "resend";
import { env } from "~/env.mjs";
import { AuthEmail, subjects, type AuthMessage } from "./auth-email";

export async function sendAuthEmail(to: string, message: AuthMessage) {
  try {
    const html = await render(AuthEmail(message));
    const result = await new Resend(env.RESEND_API_KEY).emails.send({
      from: env.EMAIL_FROM,
      to,
      subject: subjects[message.kind],
      html,
      text: toPlainText(html),
    });
    if (result.error !== null || !result.data?.id) throw new Error("Delivery rejected");
  } catch {
    // Provider exceptions can contain the address or message body.
    console.error("Auth email delivery failed", message.kind);
    throw new Error("Email delivery failed");
  }
}
