import { headers } from "next/headers";

import { auth } from "@/lib/auth";

export async function getServerSession() {
  const headerStore = await headers();
  return auth.api.getSession({
    headers: new Headers(headerStore),
  });
}
