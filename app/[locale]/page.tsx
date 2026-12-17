import type { Metadata, Viewport } from "next";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";

import { AuroraWindow } from "@/components/aurora-window";
import { SiteHeader } from "@/components/site-header";
import { instrumentSans } from "@/lib/fonts";
import { alternates } from "@/lib/i18n/alternates";
import { routing } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";

type Props = {
  params: Promise<{ locale: string }>;
};

// A phone's browser bars take the colour of the night at the top of the page.
export const viewport: Viewport = { themeColor: "#030818" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  return { alternates: alternates("/", locale) };
}

export default async function HomePage() {
  const t = await getTranslations("home");

  return (
    <div
      className={cn(
        instrumentSans.className,
        "relative h-dvh overflow-hidden bg-[#0A2430] text-[#D0FDF5]"
      )}
    >
      <AuroraWindow />
      <SiteHeader path="/" />
      <p className="pointer-events-none absolute inset-x-0 bottom-[18px] z-10 text-center text-[13px] text-[#91F9DF]">
        <span className="pointer-coarse:hidden">{t("hint")}</span>
        <span className="hidden pointer-coarse:inline">{t("hintTouch")}</span>
      </p>
    </div>
  );
}
