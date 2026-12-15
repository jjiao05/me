"use client";

import type * as React from "react";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

import { useSession } from "@/lib/auth-client";
import { usePathname, useRouter } from "@/lib/i18n/navigation";
import { safeNextPath } from "@/lib/safe-next-path";

type AuthGateProps = {
  children: React.ReactNode;
  mode: "require-auth" | "require-guest";
};

export function AuthGate({ children, mode }: AuthGateProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;

    if (mode === "require-auth" && !session) {
      const query = searchParams.toString();
      router.replace({
        pathname: "/login",
        query: { next: query ? `${pathname}?${query}` : pathname },
      });
    }

    if (mode === "require-guest" && session) {
      router.replace(safeNextPath(searchParams.get("next")));
    }
  }, [isPending, mode, pathname, router, session, searchParams]);

  if (isPending) {
    return null;
  }

  if (mode === "require-auth" && !session) {
    return null;
  }

  if (mode === "require-guest" && session) {
    return null;
  }

  return <>{children}</>;
}
