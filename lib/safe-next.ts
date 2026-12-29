const ORIGIN = "http://site.invalid";

/** The path to go to after sign-in, ignoring anything that leaves this site. */
export function safeNext(next: string | null | undefined): string {
  if (!next?.startsWith("/")) return "/boards";
  try {
    // Browsers read "//host" and "/\host" as another site; so does URL.
    const url = new URL(next, ORIGIN);
    if (url.origin === ORIGIN) return url.pathname + url.search;
  } catch {}
  return "/boards";
}
