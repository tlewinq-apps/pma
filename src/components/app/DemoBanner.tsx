import { SignInButton } from "./SignInButton";

/** Shown to public demo visitors on every page: what they're looking at, and the way to try PMA on their own app. */
export function DemoBanner() {
  return (
    <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-foreground/10 bg-card/95 px-5 py-2.5 backdrop-blur">
      <p className="text-sm">
        <span className="font-semibold">You&apos;re looking around the PMA demo.</span>{" "}
        <span className="text-muted-foreground">Press anything: it plays out in your browser, nothing is saved, and a refresh starts over.</span>
      </p>
      <div className="w-full sm:w-auto"><SignInButton label="Try it on your own app" /></div>
    </div>
  );
}
