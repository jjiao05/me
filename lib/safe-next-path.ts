const ORIGIN = "http://next.invalid";

// Browsers drop tabs and newlines from URLs and read "\" as "/", so "/\t/evil.com"
// would leave the site, and dot segments collapse, so "/.//evil.com" becomes
// "//evil.com": keep only a path that parses onto our own origin with one slash.
export function safeNextPath(value: string | null | undefined): string {
  if (!value?.startsWith("/")) {
    return "/";
  }
  try {
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN || url.pathname.startsWith("//")) {
      return "/";
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}
