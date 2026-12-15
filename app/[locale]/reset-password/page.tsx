import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { AuthGate } from "@/components/auth-gate";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthGate mode="require-guest">
      <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <ResetPasswordForm />
        </div>
      </div>
    </AuthGate>
  );
}
