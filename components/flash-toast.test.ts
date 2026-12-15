import { expect, test } from "bun:test";

import { resolveMessage } from "@/components/flash-toast";
import en from "@/messages/en.json";

test.each([
  ["i18n:auth.invalidCredentials", "Invalid email or password"],
  ["Your account is locked: call +1 555 0100", null],
  ["i18n:Your account is locked: call +1 555 0100", null],
  ["i18n:auth", null],
])("resolveMessage(%p) is %p", (value, expected) => {
  expect(resolveMessage(en, value)).toBe(expected);
});
