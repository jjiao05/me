import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// A worktree in .claude/worktrees sits inside the main checkout, whose lockfile
// Next would otherwise take as the root.
const root = import.meta.dirname;

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: root,
  turbopack: { root },
  compress: false,
};

const withNextIntl = createNextIntlPlugin("./lib/i18n/request.ts");

export default withNextIntl(nextConfig);
