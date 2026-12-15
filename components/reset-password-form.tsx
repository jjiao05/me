"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { CheckCircle, KeyRound, Loader2, Lock, XCircle } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { resetPassword } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Link } from "@/lib/i18n/navigation";

export function ResetPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const searchParams = useSearchParams();
  const t = useTranslations("auth.resetPassword");
  const tc = useTranslations("common");

  const token = searchParams.get("token");
  const error = searchParams.get("error");

  if (error === "INVALID_TOKEN" || !token) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card className="overflow-hidden border-0 shadow-xl pt-0 pb-0">
          <div className="h-2 bg-gradient-to-r from-destructive via-destructive/80 to-destructive" />
          <CardHeader className="text-center pb-2 pt-8 px-8">
            <div className="mx-auto mb-4 size-14 rounded-full bg-gradient-to-br from-destructive to-destructive/80 flex items-center justify-center shadow-lg">
              <XCircle className="h-7 w-7 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight">
              {t("invalidToken")}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {t("invalidTokenDescription")}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8 pt-4">
            <Link
              href="/forgot-password"
              className={cn(buttonVariants(), "w-full")}
            >
              {t("requestNewLink")}
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card className="overflow-hidden border-0 shadow-xl pt-0 pb-0">
          <div className="h-2 bg-gradient-to-r from-primary via-accent to-primary" />
          <CardHeader className="text-center pb-2 pt-8 px-8">
            <div className="mx-auto mb-4 size-14 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg">
              <CheckCircle className="h-7 w-7 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight">
              {t("success")}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {t("successDescription")}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8 pt-4">
            <Link href="/login" className={cn(buttonVariants(), "w-full")}>
              {tc("backToLogin")}
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const newPassword = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      toast.error(t("passwordTooShort"));
      setIsLoading(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error(t("passwordMismatch"));
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await resetPassword({
        newPassword,
        token: token ?? "",
      });

      if (error) {
        if (error.status === 429) {
          toast.error(tc("tooManyRequests"));
        } else if (error.code === "INVALID_TOKEN") {
          toast.error(t("invalidToken"));
        } else if (error.code === "PASSWORD_TOO_SHORT") {
          toast.error(t("passwordTooShort"));
        } else {
          toast.error(t("error"));
        }
        setIsLoading(false);
        return;
      }

      setIsSuccess(true);
    } catch {
      toast.error(t("error"));
      setIsLoading(false);
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden border-0 shadow-xl pt-0 pb-0">
        <div className="h-2 bg-gradient-to-r from-primary via-accent to-primary" />
        <CardHeader className="text-center pb-2 pt-8 px-8">
          <div className="mx-auto mb-4 size-14 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg ring-4 ring-accent/20">
            <KeyRound className="h-7 w-7 text-accent" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">
            {t("title")}
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {t("description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-8 pb-8 pt-4">
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="password">
                  {t("newPasswordLabel")}
                </FieldLabel>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder={t("newPasswordPlaceholder")}
                    className="pl-10"
                    disabled={isLoading}
                    required
                    minLength={8}
                    autoFocus
                  />
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="confirmPassword">
                  {t("confirmPasswordLabel")}
                </FieldLabel>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    placeholder={t("confirmPasswordPlaceholder")}
                    className="pl-10"
                    disabled={isLoading}
                    required
                    minLength={8}
                  />
                </div>
              </Field>
              <Field className="pt-2">
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("submitting")}
                    </>
                  ) : (
                    t("submit")
                  )}
                </Button>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
