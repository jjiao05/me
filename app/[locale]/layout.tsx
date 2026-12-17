import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "../globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { notFound } from "next/navigation";

import { routing } from "@/lib/i18n/routing";
import { env } from "@/lib/env";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: (typeof routing.locales)[number] }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "common" });

  const title = t("appName");
  const description = t("appDescription");

  return {
    title: { default: title, template: `%s · ${title}` },
    description,
    metadataBase: new URL(env.app.url),
    openGraph: {
      title,
      description,
      siteName: title,
      locale: locale === "zh" ? "zh_CN" : "en_US",
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

// APP_URL is read at runtime so one image serves every environment; a page
// prerendered at build time would carry the build's placeholder instead.
export const dynamic = "force-dynamic";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export default async function RootLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);

  const messages = await getMessages({ locale });

  return (
    <html
      lang={locale === "zh" ? "zh-CN" : "en"}
      className={cn(inter.variable, geistMono.variable)}
      suppressHydrationWarning
    >
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          forcedTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <NextIntlClientProvider locale={locale} messages={messages}>
            <NuqsAdapter>
              <div className="min-h-svh flex flex-col">
                <main className="flex-1">{children}</main>
              </div>
            </NuqsAdapter>
          </NextIntlClientProvider>
          <Toaster richColors expand position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
