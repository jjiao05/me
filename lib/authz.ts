import "server-only";

import { getLocale } from "next-intl/server";

import { getServerSession } from "@/lib/auth-server";
import { redirect } from "@/lib/i18n/navigation";

async function requireSession(nextPath: string) {
  const session = await getServerSession();
  if (!session) {
    return redirect({
      href: { pathname: "/login", query: { next: nextPath } },
      locale: await getLocale(),
    });
  }
  return session;
}

export async function requireUserId(nextPath: string) {
  const session = await requireSession(nextPath);
  return session.user.id;
}

export async function requireAdmin(nextPath: string) {
  const session = await requireSession(nextPath);
  if (!session.user.role?.split(",").includes("admin")) {
    return redirect({ href: "/", locale: await getLocale() });
  }
  return session.user.id;
}
