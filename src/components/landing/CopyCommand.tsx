"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** A terminal block with one Copy button for all of its lines. */
export function CopyCommand({ lines }: { lines: string[] }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // No clipboard (an insecure context, say): the text is still there to select.
    }
  }
  return (
    <div className="relative overflow-hidden rounded-xl bg-[#1d2129] text-[#e9e6df] shadow-lift">
      <div className="flex items-center justify-between border-b border-white/8 px-4 py-2.5">
        <span className="font-mono text-[11px] tracking-[0.16em] text-white/45 uppercase">Terminal</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[13px] leading-6">
        {lines.map((l) => (
          <div key={l}><span className="select-none text-[#7f9cf0]">$ </span>{l}</div>
        ))}
      </pre>
      <span aria-live="polite" className="sr-only">{copied ? "Copied to the clipboard" : ""}</span>
    </div>
  );
}
