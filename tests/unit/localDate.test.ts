// Dates shown in the app: the server's HTML and the browser's first render must write a date the same way, or React
// throws the page's HTML away (error #418). That shared form is US English in UTC, whatever the machine's time zone.
import { describe, expect, it } from "vitest";
import { formatDate } from "@/components/ui/LocalDate";

describe("formatDate", () => {
  const lateEvening = "2026-12-10T03:30:00Z"; // Dec 9 in Chicago, Dec 10 in UTC
  it("writes the same thing on any machine before hydrating", () => {
    expect(formatDate(lateEvening, { month: "short", day: "numeric" }, false)).toBe("Dec 10");
    expect(formatDate(lateEvening, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }, false)).toBe("Dec 10, 3:30 AM");
  });
  it("uses the reader's own time zone once hydrated", () => {
    const own = new Date(lateEvening).toLocaleString(undefined, { month: "short", day: "numeric" });
    expect(formatDate(lateEvening, { month: "short", day: "numeric" }, true)).toBe(own);
  });
});
