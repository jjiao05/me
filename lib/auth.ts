import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { sendPasswordResetEmail } from "@/lib/auth-email";
import db from "@/lib/db";
import { env } from "@/lib/env";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail({
        to: user.email,
        resetUrl: url,
      });
    },
  },
  baseURL: env.app.url,
  plugins: [admin()],
  advanced: {
    // Awaiting a send made a reset for a real account measurably slower than
    // one for an unknown email. The server is long-running, so a started send
    // finishes on its own; better-auth logs one that fails.
    backgroundTasks: { handler: () => undefined },
  },
});
