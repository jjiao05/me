import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { chromium } from "playwright";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    base: { type: "string" },
    out: { type: "string" },
    width: { type: "string", default: "1280" },
    height: { type: "string", default: "800" },
    "full-page": { type: "boolean", default: false },
    email: { type: "string" },
    password: { type: "string" },
  },
});

if (
  !(values.base && values.out && positionals.length > 0) ||
  Boolean(values.email) !== Boolean(values.password)
) {
  console.error(
    "Usage: bun run screenshots --base http://localhost:3001 --out .screenshots/after [--width 1280] [--height 800] [--full-page] [--email … --password …] /login /zh/login"
  );
  process.exit(1);
}

const base = values.base.replace(/\/+$/, "");
const out = values.out;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: Number(values.width), height: Number(values.height) },
  });
  if (values.email && values.password) {
    const response = await context.request.post(
      `${base}/api/auth/sign-in/email`,
      {
        data: { email: values.email, password: values.password },
        headers: { origin: base },
      }
    );
    if (!response.ok()) {
      throw new Error(`Sign-in failed with ${response.status()}`);
    }
  }
  const page = await context.newPage();
  for (const path of positionals) {
    const response = await page.goto(`${base}${path}`, {
      waitUntil: "networkidle",
    });
    const status = response?.status() ?? 0;
    if (status >= 400) {
      console.warn(
        `${path} answered ${status}: the screenshot shows that page`
      );
    }
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({
      content: "nextjs-portal { display: none !important; }",
    });
    const name =
      path.replace(/^\/+|\/+$/g, "").replace(/[^\w-]+/g, "-") || "home";
    const file = join(out, `${name}.png`);
    await page.screenshot({ path: file, fullPage: values["full-page"] });
    console.log(file);
  }
} finally {
  await browser.close();
}
