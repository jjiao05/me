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
  const notes = await getNotes();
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
