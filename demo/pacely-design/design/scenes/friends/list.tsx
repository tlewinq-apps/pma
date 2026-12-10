// Pacely running app, Friends. A Marver frame: one screen at phone size.
const s = {
  screen: { boxSizing: "border-box", width: 390, minHeight: 844, padding: 24, fontFamily: "system-ui, sans-serif", background: "#fff7f2", color: "#1f1a17", display: "flex", flexDirection: "column", gap: 12 },
  h1: { fontSize: 28, margin: 0 },
  muted: { fontSize: 14, color: "#7a6e66", margin: 0 },
  row: { display: "flex", alignItems: "center", gap: 12, background: "#fff", border: "1px solid #f0dcd0", borderRadius: 14, padding: 14 },
  avatar: { width: 40, height: 40, borderRadius: 20, background: "#ffe4da", color: "#ff5a36", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" },
  who: { flex: 1, display: "flex", flexDirection: "column", gap: 2 },
  name: { fontSize: 16, fontWeight: 600, margin: 0 },
  km: { fontSize: 15, fontWeight: 700 },
  add: { marginTop: "auto", border: "1px dashed #e3c7b8", borderRadius: 12, padding: 16, fontSize: 16, background: "none", color: "#ff5a36" },
} as const;

export const meta = { title: "Friends", description: "Friends with their distance this week; tap a friend to open a challenge; Add a friend" };

export default function FriendsFrame() {
  return (
    <main style={s.screen}>
      <h1 style={s.h1}>Friends</h1>
      <p style={s.muted}>This week's distance</p>
      <div style={s.row} data-goto="challenge/head-to-head"><span style={s.avatar}>L</span><div style={s.who}><p style={s.name}>Leo Martins</p><p style={s.muted}>Training for a 10K</p></div><span style={s.km}>24.1 km</span></div>
      <div style={s.row}><span style={s.avatar}>A</span><div style={s.who}><p style={s.name}>Ana Souza</p><p style={s.muted}>Marathon in April</p></div><span style={s.km}>41.7 km</span></div>
      <div style={s.row}><span style={s.avatar}>C</span><div style={s.who}><p style={s.name}>Chris Park</p><p style={s.muted}>Couch to 5K</p></div><span style={s.km}>8.2 km</span></div>
      <button style={s.add}>Add a friend</button>
    </main>
  );
}
