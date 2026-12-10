// Pacely running app, Workout summary. A Marver frame: one screen at phone size.
const s = {
  screen: { boxSizing: "border-box", width: 390, minHeight: 844, padding: 24, fontFamily: "system-ui, sans-serif", background: "#fff7f2", color: "#1f1a17", display: "flex", flexDirection: "column", gap: 14 },
  kicker: { fontSize: 13, color: "#7a6e66", margin: 0 },
  h1: { fontSize: 26, margin: "2px 0 0" },
  stats: { display: "flex", gap: 10 },
  stat: { flex: 1, background: "#fff", border: "1px solid #f0dcd0", borderRadius: 14, padding: 12, display: "flex", flexDirection: "column", gap: 2 },
  num: { fontSize: 20, fontWeight: 700, margin: 0 },
  muted: { fontSize: 13, color: "#7a6e66", margin: 0 },
  label: { fontSize: 14, margin: 0 },
  chips: { display: "flex", gap: 8 },
  chipOn: { padding: "8px 12px", borderRadius: 999, fontSize: 14, background: "#ff5a36", color: "#fff" },
  chipOff: { padding: "8px 12px", borderRadius: 999, fontSize: 14, background: "#fff", color: "#7a6e66", border: "1px solid #f0dcd0" },
  note: { border: "1px solid #f0dcd0", borderRadius: 10, padding: "12px 14px", fontSize: 15, background: "#fff", minHeight: 70 },
  primary: { border: 0, borderRadius: 12, padding: 16, fontSize: 16, fontWeight: 600, background: "#ff5a36", color: "#fff" },
  past: { display: "flex", justifyContent: "space-between", fontSize: 14, padding: "10px 0", borderBottom: "1px solid #f0dcd0" },
} as const;

export const meta = { title: "Workout summary", description: "After a run: distance, time and pace, how it felt as chips, a note, Save workout; past workouts listed by date" };

export default function WorkoutSummaryFrame() {
  return (
    <main style={s.screen}>
      <p style={s.kicker}>Tuesday morning</p>
      <h1 style={s.h1}>Nice run, Maya</h1>
      <div style={s.stats}>
        <div style={s.stat}><p style={s.muted}>Distance</p><p style={s.num}>5.2 km</p></div>
        <div style={s.stat}><p style={s.muted}>Time</p><p style={s.num}>32:48</p></div>
        <div style={s.stat}><p style={s.muted}>Pace</p><p style={s.num}>6:18</p></div>
      </div>
      <p style={s.label}>How did it feel?</p>
      <div style={s.chips}><span style={s.chipOff}>Easy</span><span style={s.chipOn}>Good</span><span style={s.chipOff}>Hard</span><span style={s.chipOff}>Wrecked</span></div>
      <textarea style={s.note} placeholder="Add a note" />
      <button style={s.primary}>Save workout</button>
      <p style={s.label}>Past workouts</p>
      <div style={s.past}><span>Sun, Dec 6 · Long run</span><strong>14.0 km</strong></div>
      <div style={s.past}><span>Thu, Dec 3 · Intervals</span><strong>7.5 km</strong></div>
      <div style={s.past}><span>Tue, Dec 1 · Easy run</span><strong>5.0 km</strong></div>
    </main>
  );
}
