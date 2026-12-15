"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { requestPasswordReset } from "@/lib/auth-client";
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
import { getPathname, Link } from "@/lib/i18n/navigation";

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const locale = useLocale();
  const t = useTranslations("auth.forgotPassword");
  const tc = useTranslations("common");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email");

    if (typeof email !== "string" || !email.includes("@")) {
      toast.error(t("invalidEmail"));
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await requestPasswordReset({
        email,
        redirectTo: getPathname({ href: "/reset-password", locale }),
      });

      if (error) {
        toast.error(error.status === 429 ? tc("tooManyRequests") : t("error"));
        setIsLoading(false);
        return;
      }

      setIsSuccess(true);
    } catch {
      toast.error(t("error"));
      setIsLoading(false);
    }
  }

  if (isSuccess) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <Card className="overflow-hidden border-0 shadow-xl pt-0 pb-0">
          <div className="h-2 bg-gradient-to-r from-primary via-accent to-primary" />
          <CardHeader className="text-center pb-2 pt-8 px-8">
            <div className="mx-auto mb-4 size-14 rounded-full bg-gradient-to-br from-accent to-accent/80 flex items-center justify-center shadow-lg ring-4 ring-primary/20">
              <Mail className="h-7 w-7 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight">
              {t("checkEmail")}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {t("checkEmailDescription")}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8 pt-4">
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: "outline" }), "w-full")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {tc("backToLogin")}
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden border-0 shadow-xl pt-0 pb-0">
        <div className="h-2 bg-gradient-to-r from-primary via-accent to-primary" />
        <CardHeader className="text-center pb-2 pt-8 px-8">
          <div className="mx-auto mb-4 size-14 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg ring-4 ring-accent/20">
            <Mail className="h-7 w-7 text-accent" />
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
                <FieldLabel htmlFor="email">{t("emailLabel")}</FieldLabel>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder={t("emailPlaceholder")}
                    className="pl-10"
                    disabled={isLoading}
                    required
                    autoFocus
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
              <div className="text-center">
                <Link
                  href="/login"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {tc("backToLogin")}
                </Link>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
