// Pacely running app, Your plan. A Marver frame: one screen at phone size.
const s = {
  screen: { boxSizing: "border-box", width: 390, minHeight: 844, padding: 24, fontFamily: "system-ui, sans-serif", background: "#fff7f2", color: "#1f1a17", display: "flex", flexDirection: "column", gap: 14 },
  kicker: { fontSize: 13, color: "#7a6e66", margin: 0 },
  h1: { fontSize: 26, margin: "4px 0 0" },
  muted: { fontSize: 14, color: "#7a6e66", margin: 0 },
  label: { display: "flex", flexDirection: "column", gap: 6, fontSize: 14 },
  input: { border: "1px solid #f0dcd0", borderRadius: 10, padding: "12px 14px", fontSize: 16, background: "#fff" },
  days: { display: "flex", gap: 6 },
  dayOn: { flex: 1, display: "flex", justifyContent: "center", padding: "10px 0", borderRadius: 10, fontSize: 13, fontWeight: 600, background: "#ff5a36", color: "#fff" },
  dayOff: { flex: 1, display: "flex", justifyContent: "center", padding: "10px 0", borderRadius: 10, fontSize: 13, background: "#fff", color: "#7a6e66", border: "1px solid #f0dcd0" },
  primary: { marginTop: "auto", border: 0, borderRadius: 12, padding: 16, fontSize: 16, fontWeight: 600, background: "#ff5a36", color: "#fff" },
  small: { border: 0, background: "none", color: "#a3968d", fontSize: 12, padding: 0, alignSelf: "center" },
} as const;

export const meta = { title: "Your plan", description: "Goal, race date, training days as chips, reminder time, Continue; a small I'm not training for a race link. Also opens from Edit plan" };

export default function PlanFrame() {
  return (
    <main style={s.screen}>
      <p style={s.kicker}>Step 2 of 3</p>
      <h1 style={s.h1}>What are you training for?</h1>
      <p style={s.muted}>Your plan builds up to race day around the days you can run.</p>
      <label style={s.label}>Goal<input style={s.input} value="Half marathon" /></label>
      <label style={s.label}>Race date<input style={s.input} value="March 22, 2027" /></label>
      <label style={s.label}>Training days
        <div style={s.days}>
          <span style={s.dayOff}>Mon</span>
          <span style={s.dayOn}>Tue</span>
          <span style={s.dayOff}>Wed</span>
          <span style={s.dayOn}>Thu</span>
          <span style={s.dayOff}>Fri</span>
          <span style={s.dayOff}>Sat</span>
          <span style={s.dayOn}>Sun</span>
        </div>
      </label>
      <label style={s.label}>Remind me at<input style={s.input} value="6:30 AM" /></label>
      <button style={s.primary} data-goto="today/index">Continue</button>
      <button style={s.small}>I'm not training for a race</button>
    </main>
  );
}
