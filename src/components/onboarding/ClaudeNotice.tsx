import Link from "next/link";
import { KeyRound, ArrowRight } from "lucide-react";

/**
 * One calm line where feedback goes in (the Desk, Add feedback) while the company has no Claude key: what's waiting
 * and the way to fix it. Feedback added meanwhile isn't lost: saving the key puts it back in the queue
 * (requeueKeylessFeedback). Members can't add the key, so they're told who can.
 */
export function ClaudeNotice({ href, canEdit, waiting = 0 }: { href: string; canEdit: boolean; waiting?: number }) {
  const said = waiting === 1 ? "One piece of feedback is waiting for it." : waiting > 1 ? `${waiting} pieces of feedback are waiting for it.` : "Anything you add now waits, and is read once the key is in.";
  return (
    <div role="status" className="rise-in flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-brand/20 bg-brand/[0.06] px-4 py-3 text-sm">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-card text-brand shadow-paper"><KeyRound className="size-4" /></span>
      <p className="min-w-[14rem] flex-1 basis-0">
        <span className="font-medium">PMA needs your company&apos;s Claude key to read feedback.</span>{" "}
        <span className="text-muted-foreground">{said}{canEdit ? "" : " An owner or admin adds the key."}</span>
      </p>
      {canEdit && (
        <Link href={href} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/60">
          Add key<ArrowRight aria-hidden className="size-3.5" />
        </Link>
      )}
    </div>
  );
}
