// Pacely running app, Pacely Plus. A Marver frame: one screen at phone size.
const s = {
  screen: { boxSizing: "border-box", width: 390, minHeight: 844, padding: 24, fontFamily: "system-ui, sans-serif", background: "#1f1a17", color: "#fff", display: "flex", flexDirection: "column", gap: 14 },
  kicker: { fontSize: 13, color: "#ff8a6b", fontWeight: 700, letterSpacing: 1, margin: 0 },
  h1: { fontSize: 30, margin: "2px 0 6px" },
  item: { display: "flex", flexDirection: "column", gap: 2, background: "#2b2521", borderRadius: 14, padding: 14 },
  name: { fontSize: 16, fontWeight: 600, margin: 0 },
  muted: { fontSize: 14, color: "#bfb3aa", margin: 0 },
  price: { fontSize: 18, fontWeight: 700, margin: "8px 0 0", textAlign: "center" },
  primary: { border: 0, borderRadius: 12, padding: 16, fontSize: 16, fontWeight: 600, background: "#ff5a36", color: "#fff" },
  link: { border: 0, background: "none", color: "#bfb3aa", fontSize: 14, padding: 4 },
} as const;

export const meta = { title: "Pacely Plus", description: "What Plus adds (full training plans, audio coaching, advanced stats), the 7 day free trial, Start free trial, Restore purchase" };

export default function PaywallFrame() {
  return (
    <main style={s.screen}>
      <p style={s.kicker}>PACELY PLUS</p>
      <h1 style={s.h1}>Train for race day, not just today</h1>
      <div style={s.item}><p style={s.name}>Full training plans</p><p style={s.muted}>5K to marathon, built around your days.</p></div>
      <div style={s.item}><p style={s.name}>Audio coaching</p><p style={s.muted}>Pace cues and intervals in your ears.</p></div>
      <div style={s.item}><p style={s.name}>Advanced stats</p><p style={s.muted}>Training load, VO2 max and race predictions.</p></div>
      <p style={s.price}>7 days free</p>
      <button style={s.primary}>Start free trial</button>
      <button style={s.link}>Restore purchase</button>
    </main>
  );
}
