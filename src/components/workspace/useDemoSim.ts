"use client";
// The public demo's buttons, played in the browser (lib/demo/sim.ts). The simulated states live in this module, not in
// the component, so a run keeps going when the visitor steps back to the Desk and is still there when they return;
// a refresh clears it, as nothing was ever saved.
import { useEffect, useState, useSyncExternalStore } from "react";
import type { IssueDetail } from "@/lib/queries/issueDetail";
import { simulate, simulatePatch, simulateSolutions, withDemoProposals } from "@/lib/demo/sim";

const states = new Map<string, IssueDetail>();
const listeners = new Set<() => void>();
let version = 0;
let pending = 0;
const emit = () => { version++; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const set = (id: string, d: IssueDetail) => { states.set(id, d); emit(); };

/** The simulated state of an issue, if a visitor has pressed anything on it this visit. */
export const simulatedIssue = (id: string) => states.get(id) ?? null;

/**
 * The issue as the visitor's presses have left it, and the clock the page reads (it ticks while a run plays, so
 * "running" and "drawing" states move on). `run` and `patch` return an error message, or null when they played.
 */
export function useDemoSim(server: IssueDetail, on: boolean, serverNow: number) {
  useSyncExternalStore(subscribe, () => version, () => 0);
  const d = on ? states.get(server.id) ?? withDemoProposals(server) : server;
  const [clock, setClock] = useState(serverNow);
  const playing = useSyncExternalStore(subscribe, () => pending > 0, () => false);
  useEffect(() => {
    if (!on || !playing) return;
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, [on, playing]);

  const run = (path: string, body: Record<string, unknown> | null): string | null => {
    const start = Date.now();
    const r = simulate(d, path, body, start);
    if ("error" in r) return r.error;
    setClock(start);
    for (const step of r.steps) {
      if (step.at <= 0) { set(server.id, step.d); continue; }
      pending++;
      setTimeout(() => { pending--; setClock(Date.now()); set(server.id, step.d); }, step.at);
    }
    emit();
    return null;
  };
  const patch = (body: Record<string, unknown>): string | null => {
    const r = simulatePatch(d, body, Date.now());
    if ("error" in r) return r.error;
    set(server.id, r);
    return null;
  };
  /** Write your own, Edit, Restore and Remove on a proposal; the proposal list's own request, played here. */
  const solutions = (method: string, path: string, body: Record<string, unknown> | null): { error: string | null; id?: string } => {
    const r = simulateSolutions(d, method, path, body, Date.now());
    if ("error" in r) return { error: r.error };
    set(server.id, r.d);
    return { error: null, id: r.id };
  };
  return { d, now: on ? Math.max(serverNow, clock) : serverNow, run, patch, solutions };
}
