"use client";

import { useEffect, useRef } from "react";
import { useMessages } from "next-intl";
import { parseAsString, useQueryState } from "nuqs";
import { toast } from "sonner";

type FlashToastProps = {
  errorKey?: string;
  noticeKey?: string;
};

function getNestedValue(obj: unknown, path: string): string | null {
  const keys = path.split(".");
  let current = obj;
  for (const key of keys) {
    if (current === null || typeof current !== "object") return null;
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === "string" ? current : null;
}

// Anyone can put words in a link's ?error=, so only a key to a message in the
// message files is shown; any other value shows nothing.
export function resolveMessage(
  messages: ReturnType<typeof useMessages>,
  value: string
): string | null {
  if (!value.startsWith("i18n:")) return null;
  return getNestedValue(messages, value.slice("i18n:".length));
}

export function FlashToast({
  errorKey = "error",
  noticeKey = "notice",
}: FlashToastProps) {
  const messages = useMessages();
  const [error, setError] = useQueryState(
    errorKey,
    parseAsString.withOptions({ history: "replace", shallow: true })
  );
  const [notice, setNotice] = useQueryState(
    noticeKey,
    parseAsString.withOptions({ history: "replace", shallow: true })
  );
  const shownRef = useRef<null | { key: string; at: number }>(null);

  useEffect(() => {
    if (!error && !notice) return;

    const currentError = error;
    const currentNotice = notice;

    const key = currentError ?? currentNotice;
    if (!key) return;

    const now = Date.now();
    if (shownRef.current?.key === key && now - shownRef.current.at < 2000) {
      return;
    }
    shownRef.current = { key, at: now };

    const errorMessage = currentError && resolveMessage(messages, currentError);
    const noticeMessage =
      currentNotice && resolveMessage(messages, currentNotice);
    if (errorMessage) toast.error(errorMessage);
    if (noticeMessage) toast.success(noticeMessage);

    setError(null);
    setNotice(null);
  }, [error, notice, messages, setError, setNotice]);

  return null;
}
