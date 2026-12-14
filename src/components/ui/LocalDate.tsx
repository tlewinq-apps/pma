"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** False while the server renders and while the browser hydrates that HTML; true from the next render on. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

/**
 * A date as the reader's own language and time zone write it, or, when `local` is false, as US English in UTC: the
 * only form the server and the browser are sure to agree on.
 */
export function formatDate(at: string | number | Date, options: Intl.DateTimeFormatOptions, local: boolean): string {
  return new Date(at).toLocaleString(local ? undefined : "en-US", local ? options : { ...options, timeZone: "UTC" });
}

/**
 * A date in the reader's own time zone. The server can't know it, so the server's HTML and the first render in the
 * browser write it in UTC, and it switches right after hydrating. Formatting it in place would put "Dec 10" in the HTML
 * and "Dec 9" in the browser for a reader in Chicago, and React would throw the page's HTML away (error #418).
 */
export function LocalDate({ at, options = { month: "short", day: "numeric" } }: { at: string | number | Date; options?: Intl.DateTimeFormatOptions }) {
  const local = useHydrated();
  return <time dateTime={new Date(at).toISOString()}>{formatDate(at, options, local)}</time>;
}
