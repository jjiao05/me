"use client";

import { useState, useEffect } from "react";
import type * as React from "react";
import { useQueryState } from "nuqs";
import { useTranslations } from "next-intl";
import { Loader2, Lock, Mail } from "lucide-react";

import { cn } from "@/lib/utils";
import { signIn, useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Link, useRouter } from "@/lib/i18n/navigation";
import { safeNextPath } from "@/lib/safe-next-path";

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const { data: session, isPending } = useSession();
  const [nextPath] = useQueryState("next");
  const destination = safeNextPath(nextPath);

  useEffect(() => {
    if (isPending) return;
    if (session?.user) {
      router.replace(destination);
    }
  }, [isPending, session, destination, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const identifier = formData.get("email");
    const password = formData.get("password");

    if (typeof identifier !== "string" || typeof password !== "string") {
      toast.error(t("invalidCredentials"));
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await signIn.email({
        email: identifier.toLowerCase(),
        password,
      });

      if (error) {
        if (error.status === 429) {
          toast.error(tc("tooManyRequests"));
        } else if (error.status === 401) {
          toast.error(t("invalidCredentials"));
        } else {
          toast.error(t("unknownError"));
        }
        setIsLoading(false);
        return;
      }

      router.replace(destination);
    } catch {
      toast.error(t("unknownError"));
      setIsLoading(false);
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden border-0 shadow-xl pt-0 pb-0">
        <div className="h-2 bg-gradient-to-r from-primary via-accent to-primary" />
        <CardHeader className="text-center pb-2 pt-8 px-8">
          <CardTitle className="text-2xl font-bold tracking-tight">
            {t("welcomeBack")}
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            {t("loginDescription")}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-8 pb-8 pt-4">
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder={t("emailPlaceholder")}
                    className="pl-10"
                    disabled={isLoading}
                    autoComplete="email"
                    required
                  />
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder={t("passwordPlaceholder")}
                    className="pl-10"
                    disabled={isLoading}
                    required
                  />
                </div>
              </Field>
              <Field className="pt-2">
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("submitLogin")}
                    </>
                  ) : (
                    t("submitLogin")
                  )}
                </Button>
              </Field>
              <div className="text-center">
                <Link
                  href="/forgot-password"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {t("forgotPasswordLink")}
                </Link>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
