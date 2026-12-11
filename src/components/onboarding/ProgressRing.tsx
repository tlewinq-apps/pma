/** A small ring that fills as setup's steps are done; shared with the sidebar. */
export function ProgressRing({ done, total, className = "size-5" }: { done: number; total: number; className?: string }) {
  const r = 15.5, c = 2 * Math.PI * r, part = total ? done / total : 0;
  return (
    <svg viewBox="0 0 36 36" aria-hidden className={`-rotate-90 shrink-0 ${className}`}>
      <circle cx="18" cy="18" r={r} fill="none" strokeWidth="4" className="stroke-foreground/10" />
      <circle cx="18" cy="18" r={r} fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - part)} className="stroke-brand transition-[stroke-dashoffset] duration-700 ease-smooth" />
    </svg>
  );
}
