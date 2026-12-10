"use client";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

/** Posts to /auth/demo, by itself once the page has loaded (people) or on a click (if scripts are off or it failed). */
export function ExploreForm({ next, auto }: { next: string; auto: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const sent = useRef(false);
  useEffect(() => {
    if (auto && !sent.current) { sent.current = true; form.current?.requestSubmit(); }
  }, [auto]);
  return (
    <form ref={form} method="post" action="/auth/demo">
      <input type="hidden" name="next" value={next} />
      <Button type="submit" className="w-full">{auto ? "Opening the demo…" : "Open the demo"}</Button>
    </form>
  );
}
