import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";

import { getPathname } from "@/lib/i18n/navigation";
import { routing } from "@/lib/i18n/routing";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  const home = (l: typeof locale) => getPathname({ href: "/", locale: l });
  return {
    alternates: {
      canonical: home(locale),
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, home(l)])),
        "x-default": home(routing.defaultLocale),
      },
    },
  };
}

export default async function HomePage() {
  const t = await getTranslations("common");

  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] px-6">
      <h1 className="text-4xl md:text-5xl font-bold text-primary tracking-tight mb-4">
        {t("appName")}
      </h1>
      <p className="text-lg text-muted-foreground text-center max-w-md">
        {t("appDescription")}
      </p>
    </div>
  );
}
