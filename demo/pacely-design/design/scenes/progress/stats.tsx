// Pacely running app, Progress. A Marver frame: one screen at phone size.
const s = {
  screen: { boxSizing: "border-box", width: 390, minHeight: 844, padding: 24, fontFamily: "system-ui, sans-serif", background: "#fff7f2", color: "#1f1a17", display: "flex", flexDirection: "column", gap: 16 },
  h1: { fontSize: 28, margin: 0 },
  card: { background: "#fff", border: "1px solid #f0dcd0", borderRadius: 16, padding: 18, display: "flex", flexDirection: "column", gap: 10 },
  label: { fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "#7a6e66", margin: 0 },
  bars: { display: "flex", alignItems: "flex-end", gap: 10, height: 120 },
  b1: { flex: 1, height: 52, borderRadius: 6, background: "#ffc9b8" },
  b2: { flex: 1, height: 70, borderRadius: 6, background: "#ffc9b8" },
  b3: { flex: 1, height: 64, borderRadius: 6, background: "#ffc9b8" },
  b4: { flex: 1, height: 88, borderRadius: 6, background: "#ffc9b8" },
  b5: { flex: 1, height: 96, borderRadius: 6, background: "#ffc9b8" },
  b6: { flex: 1, height: 112, borderRadius: 6, background: "#ff5a36" },
  muted: { fontSize: 14, color: "#7a6e66", margin: 0 },
  stats: { display: "flex", gap: 10 },
  stat: { flex: 1, background: "#fff", border: "1px solid #f0dcd0", borderRadius: 14, padding: 14, display: "flex", flexDirection: "column", gap: 4 },
  num: { fontSize: 20, fontWeight: 700, margin: 0 },
  row: { display: "flex", gap: 10 },
  primary: { flex: 1, border: 0, borderRadius: 12, padding: 14, fontSize: 15, fontWeight: 600, background: "#ff5a36", color: "#fff" },
  ghost: { flex: 1, border: "1px solid #f0dcd0", borderRadius: 12, padding: 14, fontSize: 15, background: "#fff", color: "#1f1a17" },
} as const;

export const meta = { title: "Progress", description: "Weekly distance bars for six weeks, personal bests, training load and VO2 max, Share progress, Edit plan" };

export default function ProgressFrame() {
  return (
    <main style={s.screen}>
      <h1 style={s.h1}>Progress</h1>
      <section style={s.card}>
        <p style={s.label}>WEEKLY DISTANCE</p>
        <div style={s.bars}>
          <div style={s.b1} /><div style={s.b2} /><div style={s.b3} /><div style={s.b4} /><div style={s.b5} /><div style={s.b6} />
        </div>
        <p style={s.muted}>Up 18% on last week.</p>
      </section>
      <div style={s.stats}>
        <div style={s.stat}><p style={s.muted}>5 km best</p><p style={s.num}>27:41</p></div>
        <div style={s.stat}><p style={s.muted}>10 km best</p><p style={s.num}>58:02</p></div>
      </div>
      <div style={s.stats}>
        <div style={s.stat}><p style={s.muted}>Training load</p><p style={s.num}>412</p></div>
        <div style={s.stat}><p style={s.muted}>VO2 max</p><p style={s.num}>44</p></div>
      </div>
      <div style={s.row}>
        <button style={s.primary}>Share progress</button>
        <button style={s.ghost} data-goto="onboarding/plan">Edit plan</button>
      </div>
    </main>
  );
}
