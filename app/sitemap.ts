import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { routing } from "@/lib/i18n/routing";
import { getNotes } from "@/lib/notes/load";

export const dynamic = "force-dynamic";

const BASE_URL = env.app.url;

function getLocalizedUrl(locale: string, path: string): string {
  const isDefault = locale === routing.defaultLocale;
  return isDefault ? `${BASE_URL}${path}` : `${BASE_URL}/${locale}${path}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Every note is in every language under one name, so one language's list gives every address.
  const notes = await getNotes(routing.defaultLocale);
  const routes = ["", "/notes", ...notes.map((note) => `/notes/${note.slug}`)];

  return routing.locales.flatMap((locale) =>
    routes.map((route) => ({
      url: getLocalizedUrl(locale, route),
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1.0 : 0.8,
    }))
  );
}
