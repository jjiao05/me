import type { ReactNode } from "react";

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  // Since we have a `not-found.tsx` page on the root, a layout file
  // is required, even if it's just passing children through.
  return children;
}
