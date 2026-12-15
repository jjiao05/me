import { expect, test } from "bun:test";

import { safeNextPath } from "@/lib/safe-next-path";

test.each([
  ["/settings?tab=billing#plan", "/settings?tab=billing#plan"],
  [null, "/"],
  ["", "/"],
  ["settings", "/"],
  ["https://evil.example", "/"],
  ["//evil.example", "/"],
  ["/\\evil.example", "/"],
  ["/\t/evil.example", "/"],
  ["/\n/evil.example", "/"],
  ["/.//evil.example", "/"],
  ["/%2e//evil.example", "/"],
  ["/./\\evil.example", "/"],
])("safeNextPath(%p) is %p", (value, expected) => {
  expect(safeNextPath(value)).toBe(expected);
});
