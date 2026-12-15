import { createTranslator, hasLocale, type Locale } from "next-intl";
import { Resend } from "resend";

import { env } from "@/lib/env";
import { routing } from "@/lib/i18n/routing";
import en from "@/messages/en.json";
import zh from "@/messages/zh.json";

const resend = new Resend(env.email.resendApiKey);
const messages = { en, zh } satisfies Record<Locale, unknown>;

// The link's callbackURL is the reset page in the language the visitor asked
// from (forgot-password-form.tsx): the only place their locale reaches us here.
function localeOf(resetUrl: string): Locale {
  const url = new URL(resetUrl);
  const callback = new URL(url.searchParams.get("callbackURL") ?? "/", url);
  const segment = callback.pathname.split("/")[1];
  return hasLocale(routing.locales, segment) ? segment : routing.defaultLocale;
}

export function passwordResetEmail(resetUrl: string) {
  const locale = localeOf(resetUrl);
  const t = createTranslator({
    locale,
    messages: messages[locale],
    namespace: "email.resetPassword",
  });

  const text = [t("intro"), resetUrl, t("expiry")].join("\n\n");
  const html = `<!DOCTYPE html>
<html lang="${locale}">
  <body style="margin: 0; padding: 24px; background: #f4f4f5; color: #18181b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6;">
    <div style="max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #ffffff; border-radius: 12px;">
      <h1 style="margin: 0 0 16px; font-size: 20px;">${t("title")}</h1>
      <p style="margin: 0 0 24px; color: #52525b;">${t("intro")}</p>
      <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #1447e6; color: #ffffff; border-radius: 8px; font-weight: 600; text-decoration: none;">${t("action")}</a>
      <p style="margin: 24px 0 0; color: #71717a; font-size: 14px;">${t("expiry")}</p>
    </div>
  </body>
</html>`;

  return { subject: t("title"), text, html };
}

export async function sendPasswordResetEmail({
  to,
  resetUrl,
}: {
  to: string;
  resetUrl: string;
}) {
  const { error } = await resend.emails.send({
    from: env.email.fromEmail,
    to,
    ...passwordResetEmail(resetUrl),
  });
  if (error) {
    throw new Error(
      `Resend refused the password reset email: ${error.message}`
    );
  }
}
