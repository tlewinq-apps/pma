// Pacely running app, Reminders. A Marver frame: one screen at phone size.
const s = {
  screen: { boxSizing: "border-box", width: 390, minHeight: 844, padding: 24, fontFamily: "system-ui, sans-serif", background: "#fff7f2", color: "#1f1a17", display: "flex", flexDirection: "column", gap: 12 },
  h1: { fontSize: 28, margin: "0 0 6px" },
  row: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "#fff", border: "1px solid #f0dcd0", borderRadius: 14, padding: 16 },
  text: { display: "flex", flexDirection: "column", gap: 2 },
  name: { fontSize: 16, fontWeight: 600, margin: 0 },
  muted: { fontSize: 13, color: "#7a6e66", margin: 0 },
  on: { width: 48, height: 28, borderRadius: 14, background: "#ff5a36", display: "flex", justifyContent: "flex-end", padding: 3, boxSizing: "border-box" },
  off: { width: 48, height: 28, borderRadius: 14, background: "#e8dcd4", display: "flex", justifyContent: "flex-start", padding: 3, boxSizing: "border-box" },
  knob: { width: 22, height: 22, borderRadius: 11, background: "#fff" },
  time: { fontSize: 16, fontWeight: 600, color: "#ff5a36" },
} as const;

export const meta = { title: "Reminders", description: "Workout reminder push and the time it is sent, Streak at risk alerts, Friend activity" };

export default function RemindersFrame() {
  return (
    <main style={s.screen}>
      <h1 style={s.h1}>Reminders</h1>
      <div style={s.row}><div style={s.text}><p style={s.name}>Workout reminder</p><p style={s.muted}>On your training days</p></div><span style={s.on}><span style={s.knob} /></span></div>
      <div style={s.row}><div style={s.text}><p style={s.name}>Send at</p><p style={s.muted}>Your local time</p></div><span style={s.time}>6:30 AM</span></div>
      <div style={s.row}><div style={s.text}><p style={s.name}>Streak at risk</p><p style={s.muted}>At 8 PM if you haven't moved today</p></div><span style={s.on}><span style={s.knob} /></span></div>
      <div style={s.row}><div style={s.text}><p style={s.name}>Friend activity</p><p style={s.muted}>Cheers and finished challenges</p></div><span style={s.off}><span style={s.knob} /></span></div>
    </main>
  );
}
