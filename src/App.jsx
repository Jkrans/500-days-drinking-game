import { useState, useEffect, useRef } from "react";

/*
  (500) Days — Movie Night Drinking Game
  --------------------------------------
  Single-file React component. Drop into a Vite project as src/App.jsx
  and deploy to Netlify. No dependencies beyond React.

  Persistence: uses localStorage under STORAGE_KEY. Wrapped in try/catch
  so it degrades to in-memory state anywhere localStorage is blocked
  (e.g. a sandboxed preview) and persists normally on your own site.
*/

const STORAGE_KEY = "days-of-summer-game-v1";
const MAX_FLAGS = 3;
const DEFENSE_SECONDS = 20;

const RULES = [
  { emoji: "📆", text: "A new numbered day appears" },
  { emoji: "🎙️", text: "There's narration" },
  { emoji: "🥃", text: "Anyone drinks" },
  { emoji: "🎵", text: "Anyone talks about music" },
  { emoji: "🎧", text: "A new song starts" },
  { emoji: "🫠", text: "Tom misreads Summer" },
  { emoji: "🌀", text: "Summer gives a \"mixed signal\"" },
  { emoji: "💔", text: 'Someone says "love," "relationship," or "boyfriend/girlfriend"' },
  { emoji: "🗣️", text: "Tom's friends give advice" },
  { emoji: "🎬", text: "A fantasy, memory, split-screen, or expectation-vs-reality moment" },
];

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage blocked — keep running from memory */
  }
}

let idSeed = 1;
const nextId = () => `p${Date.now().toString(36)}${idSeed++}`;

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [counts, setCounts] = useState(() => RULES.map(() => 0));
  const [players, setPlayers] = useState([]);
  const [name, setName] = useState("");
  const [trial, setTrial] = useState(null); // { accuser, seconds, phase: 'defend' | 'verdict' }
  const [confirmReset, setConfirmReset] = useState(false);
  const nameRef = useRef(null);

  // Load persisted state once.
  useEffect(() => {
    const s = loadState();
    if (s) {
      if (Array.isArray(s.counts) && s.counts.length === RULES.length) setCounts(s.counts);
      if (Array.isArray(s.players)) setPlayers(s.players);
    }
    setLoaded(true);
  }, []);

  // Persist on every meaningful change (after initial load).
  useEffect(() => {
    if (!loaded) return;
    saveState({ counts, players });
  }, [loaded, counts, players]);

  // Defense countdown.
  useEffect(() => {
    if (!trial || trial.phase !== "defend") return;
    if (trial.seconds <= 0) {
      setTrial((t) => (t ? { ...t, phase: "verdict" } : t));
      return;
    }
    const id = setTimeout(
      () => setTrial((t) => (t && t.phase === "defend" ? { ...t, seconds: t.seconds - 1 } : t)),
      1000
    );
    return () => clearTimeout(id);
  }, [trial]);

  const totalDrinks = counts.reduce((a, b) => a + b, 0);

  const logRule = (i) =>
    setCounts((c) => c.map((v, idx) => (idx === i ? v + 1 : v)));

  const addPlayer = () => {
    const clean = name.trim();
    if (!clean) return;
    if (players.length >= 10) return;
    setPlayers((p) => [...p, { id: nextId(), name: clean, used: 0 }]);
    setName("");
    if (nameRef.current) nameRef.current.focus();
  };

  const removePlayer = (id) =>
    setPlayers((p) => p.filter((x) => x.id !== id));

  // Accuser spends a flag; the courtroom timer opens.
  const callRedFlag = (player) => {
    if (player.used >= MAX_FLAGS) return;
    setPlayers((p) =>
      p.map((x) => (x.id === player.id ? { ...x, used: x.used + 1 } : x))
    );
    setTrial({ accuser: player.name, seconds: DEFENSE_SECONDS, phase: "defend" });
  };

  const resetDrinks = () => {
    setCounts(RULES.map(() => 0));
  };

  const resetAll = () => {
    resetDrinks();
    setPlayers([]);
    setConfirmReset(false);
  };

  return (
    <div style={S.root}>
      <style>{CSS}</style>

      <div style={S.wrap}>
        <header style={S.header}>
          <div style={S.eyebrow}>Movie Night · Drinking Game</div>
          <h1 style={S.title}>
            <span style={S.paren}>(</span>500<span style={S.paren}>)</span> Days
          </h1>
          <p style={S.sub}>
            Author's note: This is a game about drinking. It is not a game about
            Tom and Summer. And it isn't a story about love.
          </p>
        </header>

        {/* Signature: the sip tally as a numbered card */}
        <section style={S.tally} aria-label="Sips called tonight">
          <span style={S.tallyNum} className="tally-num" key={totalDrinks}>
            {totalDrinks}
          </span>
          <span style={S.tallyLabel}>
            {totalDrinks === 1 ? "sip called tonight" : "sips called tonight"}
          </span>
        </section>

        {/* Rules */}
        <section>
          <h2 style={S.sectionH}>Drink when…</h2>
          <p style={S.sectionNote}>Tap a card each time it happens.</p>
          <ul style={S.ruleList}>
            {RULES.map((r, i) => (
              <li key={i}>
                <button
                  style={S.ruleCard}
                  className="rule-card"
                  onClick={() => logRule(i)}
                >
                  <span style={S.ruleNum}>{String(i + 1).padStart(2, "0")}</span>
                  <span style={S.ruleEmoji} aria-hidden="true">
                    {r.emoji}
                  </span>
                  <span style={S.ruleText}>{r.text}</span>
                  <span
                    style={{
                      ...S.ruleCount,
                      ...(counts[i] > 0 ? S.ruleCountOn : null),
                    }}
                  >
                    {counts[i]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Red Flag Court */}
        <section style={S.court}>
          <h2 style={S.sectionH}>
            <span style={{ color: "var(--red)" }}>Red Flag</span> Court
          </h2>
          <p style={S.sectionNote}>
            Everyone gets {MAX_FLAGS} flags for the whole movie. Throw one to say
            Tom or Summer is being ridiculous — the table has {DEFENSE_SECONDS}s
            to defend them. Loser drinks.
          </p>

          <div style={S.addRow}>
            <input
              ref={nameRef}
              style={S.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addPlayer()}
              placeholder="Add a player"
              maxLength={20}
            />
            <button
              style={S.addBtn}
              onClick={addPlayer}
              disabled={!name.trim() || players.length >= 10}
            >
              Add
            </button>
          </div>

          {players.length === 0 ? (
            <div style={S.empty}>Add players to start the trial.</div>
          ) : (
            <ul style={S.playerList}>
              {players.map((p) => {
                const remaining = MAX_FLAGS - p.used;
                return (
                  <li key={p.id} style={S.playerRow}>
                    <div style={S.playerInfo}>
                      <span style={S.playerName}>{p.name}</span>
                      <span style={S.playerMeta}>
                        {remaining > 0
                          ? `${remaining} flag${remaining === 1 ? "" : "s"} left`
                          : "out of flags"}
                      </span>
                    </div>
                    <div style={S.flagRow}>
                      {Array.from({ length: MAX_FLAGS }).map((_, fi) => {
                        const spent = fi < p.used;
                        return (
                          <button
                            key={fi}
                            className={spent ? "" : "flag-live"}
                            style={{
                              ...S.flag,
                              ...(spent ? S.flagSpent : null),
                            }}
                            disabled={spent}
                            onClick={() => callRedFlag(p)}
                            aria-label={
                              spent ? "Flag used" : `Throw a flag as ${p.name}`
                            }
                          >
                            🚩
                          </button>
                        );
                      })}
                    </div>
                    <button
                      style={S.removeBtn}
                      onClick={() => removePlayer(p.id)}
                      aria-label={`Remove ${p.name}`}
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <footer style={S.footer}>
          <button style={S.linkBtn} onClick={resetDrinks}>
            Reset sip log
          </button>
          <span style={S.dot}>·</span>
          {confirmReset ? (
            <>
              <button style={{ ...S.linkBtn, color: "var(--red)" }} onClick={resetAll}>
                Confirm wipe
              </button>
              <span style={S.dot}>·</span>
              <button style={S.linkBtn} onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button style={S.linkBtn} onClick={() => setConfirmReset(true)}>
              New night (wipe all)
            </button>
          )}
        </footer>
      </div>

      {/* Courtroom modal */}
      {trial && (
        <div style={S.overlay} onClick={() => trial.phase === "verdict" && setTrial(null)}>
          <div style={S.modal} onClick={(e) => e.stopPropagation()}>
            {trial.phase === "defend" ? (
              <>
                <div style={S.modalKicker}>🚩 {trial.accuser} throws a flag</div>
                <div
                  style={{
                    ...S.timer,
                    color: trial.seconds <= 5 ? "var(--red)" : "var(--cream)",
                  }}
                  className={trial.seconds <= 5 ? "timer-urgent" : ""}
                >
                  {trial.seconds}
                </div>
                <div style={S.modalSub}>seconds to defend them</div>
                <button
                  style={{ ...S.modalBtn, ...S.modalBtnGhost }}
                  onClick={() => setTrial((t) => ({ ...t, phase: "verdict" }))}
                >
                  Skip to verdict
                </button>
              </>
            ) : (
              <>
                <div style={S.modalKicker}>Time's up</div>
                <div style={S.verdict}>The loser drinks 🍺</div>
                <div style={S.modalSub}>
                  Whoever the table decides lost the argument takes a sip.
                </div>
                <button style={S.modalBtn} onClick={() => setTrial(null)}>
                  Done
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- styles ---------- */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,900&family=Work+Sans:wght@400;500;600&display=swap');

*, *::before, *::after { box-sizing: border-box; }
:root {
  --ink:    #101b30;
  --ink2:   #1b2c4a;
  --panel:  #223a5e;
  --panel2: #2b466e;
  --cream:  #f2ede0;
  --chalk:  #8fb6da;
  --red:    #d1495b;
  --gold:   #e0aa48;
  --line:   rgba(242,237,224,0.14);
}
body { margin: 0; }

button { font-family: inherit; cursor: pointer; }
button:focus-visible, input:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}

.rule-card { transition: transform .12s ease, background .2s ease, border-color .2s ease; }
.rule-card:hover { border-color: var(--chalk); background: var(--panel2); }
.rule-card:active { transform: scale(0.97); }

.flag-live { transition: transform .12s ease, filter .2s ease; animation: sway 3.5s ease-in-out infinite; transform-origin: bottom left; }
.flag-live:hover { transform: scale(1.15) rotate(-6deg); }
.flag-live:active { transform: scale(0.9); }

.tally-num  { animation: pop .3s ease; display: inline-block; }
.timer-urgent { animation: pulse .5s ease-in-out infinite; }

@keyframes pop  { 0% { transform: scale(0.6); } 60% { transform: scale(1.25); } 100% { transform: scale(1); } }
@keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.12); } }
@keyframes sway { 0%,100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
@keyframes fadein { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

@media (prefers-reduced-motion: reduce) {
  *, .flag-live { animation: none !important; transition: none !important; }
}
`;

const S = {
  root: {
    fontFamily: "'Work Sans', system-ui, sans-serif",
    color: "var(--cream)",
    minHeight: "100vh",
    background:
      "radial-gradient(1200px 600px at 50% -10%, #23385c 0%, var(--ink2) 45%, var(--ink) 100%)",
    padding: "28px 16px 64px",
  },
  wrap: { maxWidth: 620, margin: "0 auto" },

  header: { textAlign: "center", marginBottom: 22 },
  eyebrow: {
    fontSize: 12,
    letterSpacing: "0.22em",
    textTransform: "uppercase",
    color: "var(--chalk)",
    marginBottom: 8,
  },
  title: {
    fontFamily: "'Fraunces', serif",
    fontWeight: 900,
    fontSize: "clamp(44px, 13vw, 78px)",
    lineHeight: 0.95,
    margin: 0,
    color: "var(--cream)",
    letterSpacing: "-0.02em",
  },
  paren: { color: "var(--gold)", fontWeight: 400 },
  sub: {
    maxWidth: 380,
    margin: "12px auto 0",
    fontSize: 13,
    lineHeight: 1.5,
    color: "rgba(242,237,224,0.6)",
    fontStyle: "italic",
  },

  tally: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    background:
      "linear-gradient(160deg, rgba(209,73,91,0.16), rgba(224,170,72,0.12))",
    border: "2px dashed var(--chalk)",
    borderRadius: 18,
    padding: "24px 18px 22px",
    marginBottom: 30,
    boxShadow: "0 10px 30px rgba(0,0,0,0.28)",
  },
  tallyLabel: {
    fontSize: 13,
    letterSpacing: "0.22em",
    textTransform: "uppercase",
    color: "rgba(242,237,224,0.7)",
  },
  tallyNum: {
    fontFamily: "'Fraunces', serif",
    fontWeight: 900,
    fontSize: "clamp(64px, 20vw, 100px)",
    lineHeight: 1,
    color: "var(--gold)",
  },

  sectionH: {
    fontFamily: "'Fraunces', serif",
    fontWeight: 600,
    fontSize: 26,
    margin: "0 0 2px",
  },
  sectionNote: { margin: "0 0 14px", fontSize: 13, color: "rgba(242,237,224,0.55)" },

  ruleList: { listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 },
  ruleCard: {
    width: "100%",
    display: "grid",
    gridTemplateColumns: "auto auto 1fr auto",
    alignItems: "center",
    gap: 12,
    textAlign: "left",
    background: "var(--panel)",
    border: "1px solid var(--line)",
    borderRadius: 14,
    padding: "13px 15px",
    color: "var(--cream)",
  },
  ruleNum: {
    fontFamily: "'Fraunces', serif",
    fontWeight: 900,
    fontSize: 17,
    color: "var(--chalk)",
    width: 26,
  },
  ruleEmoji: { fontSize: 20 },
  ruleText: { fontSize: 14.5, lineHeight: 1.35 },
  ruleCount: {
    minWidth: 30,
    textAlign: "center",
    fontFamily: "'Fraunces', serif",
    fontWeight: 900,
    fontSize: 18,
    color: "rgba(242,237,224,0.28)",
  },
  ruleCountOn: { color: "var(--gold)" },

  court: {
    marginTop: 34,
    background: "var(--ink2)",
    border: "1px solid var(--line)",
    borderRadius: 18,
    padding: "20px 18px 22px",
  },
  addRow: { display: "flex", gap: 8, marginBottom: 14 },
  input: {
    flex: 1,
    background: "var(--ink)",
    border: "1px solid var(--line)",
    borderRadius: 10,
    padding: "11px 13px",
    color: "var(--cream)",
    fontSize: 15,
  },
  addBtn: {
    background: "var(--cream)",
    color: "#1b2c4a",
    border: "none",
    borderRadius: 10,
    padding: "0 18px",
    fontWeight: 600,
    fontSize: 15,
  },
  empty: {
    textAlign: "center",
    padding: "18px 0",
    color: "rgba(242,237,224,0.45)",
    fontSize: 14,
    fontStyle: "italic",
  },
  playerList: { listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 },
  playerRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    background: "var(--panel)",
    border: "1px solid var(--line)",
    borderRadius: 12,
    padding: "10px 12px",
    animation: "fadein .25s ease",
  },
  playerInfo: { minWidth: 92, display: "flex", flexDirection: "column" },
  playerName: { fontWeight: 600, fontSize: 15 },
  playerMeta: { fontSize: 11.5, color: "rgba(242,237,224,0.5)" },
  flagRow: { display: "flex", gap: 4, marginLeft: "auto" },
  flag: {
    fontSize: 22,
    lineHeight: 1,
    background: "transparent",
    border: "none",
    padding: 4,
  },
  flagSpent: { filter: "grayscale(1)", opacity: 0.28, cursor: "default" },
  removeBtn: {
    background: "transparent",
    border: "none",
    color: "rgba(242,237,224,0.4)",
    fontSize: 14,
    padding: 4,
  },

  footer: {
    marginTop: 30,
    textAlign: "center",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  linkBtn: {
    background: "transparent",
    border: "none",
    color: "rgba(242,237,224,0.6)",
    fontSize: 13,
    textDecoration: "underline",
    textUnderlineOffset: 3,
  },
  dot: { color: "rgba(242,237,224,0.3)" },

  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(10,15,26,0.82)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    zIndex: 50,
    animation: "fadein .2s ease",
  },
  modal: {
    width: "100%",
    maxWidth: 360,
    textAlign: "center",
    background: "var(--panel)",
    border: "2px solid var(--gold)",
    borderRadius: 20,
    padding: "28px 24px 24px",
    boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
  },
  modalKicker: { fontSize: 14, color: "var(--chalk)", fontWeight: 600, marginBottom: 6 },
  timer: {
    fontFamily: "'Fraunces', serif",
    fontWeight: 900,
    fontSize: 92,
    lineHeight: 1,
    margin: "6px 0",
  },
  modalSub: { fontSize: 14, color: "rgba(242,237,224,0.6)", marginBottom: 20 },
  verdict: {
    fontFamily: "'Fraunces', serif",
    fontWeight: 900,
    fontSize: 34,
    margin: "8px 0 6px",
    color: "var(--cream)",
  },
  modalBtn: {
    width: "100%",
    background: "var(--gold)",
    color: "#2a2410",
    border: "none",
    borderRadius: 12,
    padding: "13px",
    fontWeight: 600,
    fontSize: 15,
  },
  modalBtnGhost: {
    background: "transparent",
    color: "rgba(242,237,224,0.7)",
    border: "1px solid var(--line)",
  },
};
