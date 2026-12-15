import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

// Built at request time: at build time APP_URL is a placeholder.
export const dynamic = "force-dynamic";

// The sign-in pages stay crawlable so that crawlers see their noindex.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: "/api/" }],
    sitemap: `${env.app.url}/sitemap.xml`,
  };
}
