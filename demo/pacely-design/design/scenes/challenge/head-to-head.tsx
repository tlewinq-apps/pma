// Pacely running app, Challenge. A Marver frame: one screen at phone size.
const s = {
  screen: { boxSizing: "border-box", width: 390, minHeight: 844, padding: 24, fontFamily: "system-ui, sans-serif", background: "#fff7f2", color: "#1f1a17", display: "flex", flexDirection: "column", gap: 14 },
  kicker: { fontSize: 13, color: "#7a6e66", margin: 0 },
  h1: { fontSize: 26, margin: "2px 0 0" },
  label: { display: "flex", flexDirection: "column", gap: 6, fontSize: 14 },
  select: { border: "1px solid #f0dcd0", borderRadius: 10, padding: "12px 14px", fontSize: 16, background: "#fff" },
  card: { background: "#fff", border: "1px solid #f0dcd0", borderRadius: 16, padding: 18, display: "flex", flexDirection: "column", gap: 12 },
  line: { display: "flex", justifyContent: "space-between", fontSize: 16 },
  backA: { height: 12, borderRadius: 6, background: "#f6e6dc", display: "flex" },
  fillA: { width: 196, height: 12, borderRadius: 6, background: "#ff5a36" },
  fillB: { width: 230, height: 12, borderRadius: 6, background: "#1f1a17" },
  muted: { fontSize: 14, color: "#7a6e66", margin: 0 },
  primary: { marginTop: "auto", border: 0, borderRadius: 12, padding: 16, fontSize: 16, fontWeight: 600, background: "#ff5a36", color: "#fff" },
} as const;

export const meta = { title: "Challenge", description: "You and a friend: which challenge (most distance this week, fastest 5K), who leads, both progress bars, Send a cheer; ends on Sunday" };

export default function ChallengeFrame() {
  return (
    <main style={s.screen}>
      <p style={s.kicker}>You and Leo</p>
      <h1 style={s.h1}>Most distance this week</h1>
      <label style={s.label}>Challenge<select style={s.select}><option selected>Most distance this week</option><option>Fastest 5K</option></select></label>
      <section style={s.card}>
        <div style={s.line}><span>You</span><strong>18.4 km</strong></div>
        <div style={s.backA}><div style={s.fillA} /></div>
        <div style={s.line}><span>Leo</span><strong>24.1 km</strong></div>
        <div style={s.backA}><div style={s.fillB} /></div>
        <p style={s.muted}>Leo leads by 5.7 km. Ends Sunday at midnight.</p>
      </section>
      <button style={s.primary}>Send a cheer</button>
    </main>
  );
}
