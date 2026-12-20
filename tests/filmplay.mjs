// Run: node tests/filmplay.mjs <video 0-11> [silent|voice] (needs @napi-rs/canvas). Plays a club video through the real player with a pretend page, clock and voice, and checks every cued player stays put until their word and arrives after it.
// Plays a film through the real Player code (films.js) with a pretend page and a pretend clock,
// optionally with a pretend voice that reports each word, and checks each cued player moves on its word.
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
GlobalFonts.registerFromPath(new URL("../docs/fonts/anton-latin.woff2", import.meta.url).pathname, "Anton");
const [,, which = "0", mode = "silent", shots = ""] = process.argv;
let T = 0, seq = 0; const timers = new Map();
globalThis.performance = { now: () => T };
globalThis.setTimeout = (f, ms = 0) => { const id = ++seq; timers.set(id, { at: T + Math.max(0, ms), f }); return id; };
globalThis.clearTimeout = (id) => timers.delete(id);
globalThis.requestAnimationFrame = (f) => setTimeout(() => f(T), 16);
globalThis.cancelAnimationFrame = (id) => timers.delete(id);
globalThis.getComputedStyle = () => ({ fontSize: "48px" });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const said = [];
const win = { devicePixelRatio: 1 };
if (mode === "voice") {
  const RATE = 0.36; // seconds a word, a little different from the page's own estimate
  class U { constructor(t) { this.text = t; } }
  let live = [];
  win.SpeechSynthesisUtterance = U;
  win.speechSynthesis = {
    getVoices: () => [{ name: "Google UK English Female", lang: "en-GB" }, { name: "Daniel", lang: "en-GB" }, { name: "Karen", lang: "en-AU" }],
    addEventListener() {},
    cancel() { live.forEach((id) => timers.delete(id)); live = []; },
    speak(u) {
      said.push(u.voice?.name);
      const words = u.text.split(" "); let at = 0; const starts = words.map((w) => { const s = at; at += w.length + 1; return s; });
      live.push(setTimeout(() => u.onstart?.(), 60));
      starts.forEach((c, i) => live.push(setTimeout(() => u.onboundary?.({ name: "word", charIndex: c }), 80 + i * RATE * 1000)));
      live.push(setTimeout(() => u.onend?.(), 80 + words.length * RATE * 1000 + 150));
    },
  };
}
globalThis.window = win;
globalThis.document = { querySelectorAll: () => [], body: null };
const F = await import((process.env.ROOT || new URL("../docs/js", import.meta.url).pathname) + "/films.js");
const { CLUB_FILMS } = await import((process.env.ROOT || new URL("../docs/js", import.meta.url).pathname) + "/filmlib.js");
const fake = () => { const cl = new Set(); return { textContent: "", innerHTML: "", style: {}, dataset: {}, scrollWidth: 0, offsetWidth: 0, parentElement: { clientWidth: 400 },
  classList: { add: (c) => cl.add(c), remove: (c) => cl.delete(c), toggle: (c, on) => (on ?? !cl.has(c)) ? cl.add(c) : cl.delete(c), contains: (c) => cl.has(c) }, setAttribute() {} }; };
const film = CLUB_FILMS[+which].film;
const canvas = createCanvas(400, 500); canvas.getBoundingClientRect = () => ({ width: 400, height: 500 });
const parts = { ".film-canvas": canvas }, dots = film.scenes.map(fake);
const el = { ...fake(), isConnected: true, dataset: { film: JSON.stringify(film) },
  querySelector: (sel) => parts[sel] || (parts[sel] = fake()), querySelectorAll: (sel) => (sel === ".film-dots button" ? dots : []) };
F.mountFilms({ querySelectorAll: () => [el] });
const p = F.playerOf(el);
if (!p) { console.log("player did not start"); process.exit(1); }
// log every drawing
const log = []; const paint = p.paint.bind(p);
p.paint = () => { paint(); log.push({ T, i: p.i, start: p.start, pos: JSON.parse(JSON.stringify(p.drawn.pos)), bounds: p.bounds, reached: [...(p.reached || [])] }); };
const wantShots = shots ? shots.split(",").map(Number) : [];
p.play(0);
const END = 200000;
while (T < END && (p.playing || timers.size)) {
  let next = null; for (const [id, t] of timers) if (!next || t.at < next[1].at || (t.at === next[1].at && id < next[0])) next = [id, t];
  if (!next) break;
  const [id, t] = next; timers.delete(id); T = t.at;
  if (wantShots.length && T >= wantShots[0] * 1000) { (await import("fs")).writeFileSync(`shot_${which}_${wantShots[0]}.png`, canvas.toBuffer("image/png")); wantShots.shift(); }
  t.f(T);
  if (!p.playing && !p.el.classList.contains("ended")) {}
}
// check: every cued player is still at their start just before their word, and has arrived 1.8 s after it
if (!F.estimateWords) { console.log(`old player: ${log.length} drawings in ${(T / 1000).toFixed(1)} s of playing, scenes drawn: ${[...new Set(log.map((r) => r.i))].join(",")}`); process.exit(0); }
const frames = F.resolveFilm(film);
const scenesStart = {}; for (const r of log) if (scenesStart[r.i] === undefined || r.start > scenesStart[r.i]) scenesStart[r.i] = r.start;
let checks = 0, fails = 0; const lines = [];
const at = (ms) => { let best = null; for (const r of log) if (r.T <= ms) best = r; return best; };
frames.forEach((fr, i) => {
  const st = scenesStart[i]; if (st === undefined) { lines.push(`part ${i + 1} never shown`); fails++; return; }
  for (const ar of fr.arrows) {
    if (!ar.team || ar.atIdx < 0) continue;
    const word = F.sayWords(fr.s.say).words[ar.atIdx];
    // when the word was said: from the voice's word reports, or the page's estimate
    const rows = log.filter((r) => r.i === i && r.start === st);
    const last = rows[rows.length - 1];
    const tw = last.bounds ? (last.reached[ar.atIdx] ?? null) : F.estimateWords(fr)(ar.atIdx);
    if (tw == null) { lines.push(`part ${i + 1} ${ar.mover}: word "${word}" never reported`); fails++; continue; }
    const before = at(st + tw * 1000 - 120), after = at(st + (tw + 1.75) * 1000);
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const okB = before && before.i === i && d(before.pos[ar.mover], ar.a) < 1.5, okA = after && after.i === i && d(after.pos[ar.mover], ar.b) < 1.5;
    checks++;
    if (!okB || !okA) { fails++; lines.push(`part ${i + 1} ${ar.mover} on "${word}" at ${tw.toFixed(1)}s: before ${okB ? "ok" : "MOVED EARLY/missing"}, after ${okA ? "ok" : "NOT THERE"}`); }
    else if (lines.length < 0) {}
  }
});
for (const [i, s] of Object.entries(scenesStart)) if (process.env.STARTS) console.log("part", +i + 1, "starts", (s / 1000).toFixed(2));
const total = (log[log.length - 1].T / 1000).toFixed(1);
console.log(`${film.title} [${mode}] played ${total}s, ${log.length} drawings, ${checks} moves checked, ${fails} failed${said.length ? `, voice: ${[...new Set(said)].join(",")}` : ""}`);
lines.slice(0, 12).forEach((l) => console.log("  " + l));
