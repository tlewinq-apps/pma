// Pacely running app, Today. A Marver frame: one screen at phone size.
const s = {
  screen: { boxSizing: "border-box", width: 390, minHeight: 844, padding: 24, fontFamily: "system-ui, sans-serif", background: "#fff7f2", color: "#1f1a17", display: "flex", flexDirection: "column", gap: 16 },
  top: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  kicker: { fontSize: 13, color: "#7a6e66", margin: 0 },
  h1: { fontSize: 24, margin: "2px 0 0" },
  streak: { flexShrink: 0, whiteSpace: "nowrap", fontSize: 14, fontWeight: 700, color: "#ff5a36", background: "#ffe4da", borderRadius: 999, padding: "6px 12px" },
  card: { background: "#fff", border: "1px solid #f0dcd0", borderRadius: 16, padding: 18, display: "flex", flexDirection: "column", gap: 8 },
  label: { fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "#7a6e66", margin: 0 },
  big: { fontSize: 24, fontWeight: 700, margin: 0 },
  muted: { fontSize: 14, color: "#7a6e66", margin: 0 },
  primary: { border: 0, borderRadius: 12, padding: 16, fontSize: 16, fontWeight: 600, background: "#ff5a36", color: "#fff" },
  barBack: { height: 10, borderRadius: 5, background: "#f6e6dc", display: "flex" },
  barFill: { width: 252, height: 10, borderRadius: 5, background: "#ff5a36" },
  row: { display: "flex", gap: 10 },
  chip: { flex: 1, border: "1px solid #f0dcd0", borderRadius: 12, padding: 12, fontSize: 14, background: "#fff", textAlign: "center" },
  plus: { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#1f1a17", color: "#fff", borderRadius: 16, padding: 16, fontSize: 14 },
  plusBtn: { border: 0, borderRadius: 999, padding: "8px 14px", fontSize: 13, fontWeight: 600, background: "#ff5a36", color: "#fff" },
} as const;

export const meta = { title: "Today", description: "Today's planned workout with Start workout, the streak, the weekly distance goal, Friends and Log shortcuts, a Try Plus banner" };

export default function TodayFrame() {
  return (
    <main style={s.screen}>
      <div style={s.top}>
        <div>
          <p style={s.kicker}>Tuesday, week 6 of 12</p>
          <h1 style={s.h1}>Good morning, Maya</h1>
        </div>
        <span style={s.streak}>12 day streak</span>
      </div>
      <section style={s.card}>
        <p style={s.label}>TODAY'S WORKOUT</p>
        <p style={s.big}>Easy run, 5 km</p>
        <p style={s.muted}>Keep it conversational: 6:10 to 6:40 per km.</p>
        <button style={s.primary} data-goto="workout/summary">Start workout</button>
      </section>
      <section style={s.card}>
        <p style={s.label}>THIS WEEK</p>
        <p style={s.big}>18.4 of 25 km</p>
        <div style={s.barBack}><div style={s.barFill} /></div>
      </section>
      <div style={s.row}>
        <button style={s.chip} data-goto="friends/list">Challenge a friend</button>
        <button style={s.chip} data-goto="workout/summary">Log a workout</button>
      </div>
      <div style={s.plus}>
        <span>Audio coaching and full plans</span>
        <button style={s.plusBtn} data-goto="plus/paywall">Try Plus</button>
      </div>
    </main>
  );
}
