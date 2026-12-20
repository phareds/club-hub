// Formation videos: short animated explainers, drawn live on a tilted pitch and read aloud by the
// device's own voice (Australian where the device has one, otherwise British). Nothing is recorded,
// so a coach (or Club AI) can change a video just by changing its words and moves.
//
// A video ("film") is short JSON text:
//   { v: 1, id, title, where, moment, format: "7v7", formation: "2-3-1", from, scenes: [scene, …] }
// Each scene is one chapter of the video:
//   tag   small red words above the headline ("THE 2")
//   head  the big headline ("THE DEFENDERS")
//   sub   the small line under it ("SPLIT WIDE · EASY PASS OUT")
//   say   what the voice says (also shown as captions)
//   cam   [x, y, zoom]: where the camera looks (zoom 1 = the whole pitch, up to 3)
//   reset true to put everyone back in the starting shape first
//   pos   { key: [x, y] } players who move in this scene. They stay there in later scenes.
//   ball  [x, y], or a player's key
//   hi    keys of players to circle; bad: keys to circle in pink (a mistake)
//   tags  { key: "WINGER" } small labels over players
//   arrows [{ k: "pass" | "run" | "dribble", a: key or [x, y], b: key or [x, y] }]
//   zones [{ r: [x0, y0, x1, y1], t: "bad" | "good" | "info", label: "4 V 2" }]
//   moves true: everyone who moves runs there over about 2 seconds, each with a run arrow
//   areas true (all our players) or keys: the patch of pitch each one covers, moving with them
//   cue   { key: "word" }: that player starts moving when the voice says that word
//   go    a word: the passes start when the voice says it (each arrow can also have at: "word")
//   dim   keys of players to fade
//   opp   false to hide the other team
// Coordinates are pitch percentages, as in pitch.js: x 0 = left touchline, 100 = right;
// y 0 = our goal line, 100 = theirs (we attack up the screen).
// Our players use the formation's position keys (gk, l0p0, …). The other team's keys start with "o".
import { esc } from "./util.js";
import { FORMATS, parseFormation, positionsFor } from "./pitch.js";

export const FILM_MAX = { scenes: 12, perForm: 6, text: 9000, say: 420, head: 30, tag: 22, sub: 64, title: 60, where: 40, label: 14, arrows: 6, zones: 2, hi: 8 };
export const FILM_WHERE = ["How it works", "Building from the back", "Attacking in their half", "Pressing high", "Defending in a mid block", "Defending in a low block", "When we lose the ball", "When we win the ball", "Our goal kick", "Their goal kick", "Set piece", "Other"];
// Pitch sizes in metres (width, length) for the look of each format.
const PITCH_M = { "5v5": [30, 40], "7v7": [40, 55], "9v9": [50, 70], "11v11": [68, 105] };
// The other team lines up like this in every video.
export const OPP_FORM = { "5v5": "2-1-1", "7v7": "2-3-1", "9v9": "3-3-2", "11v11": "4-4-2" };
export const FORMAT_WORDS = { "5v5": "5-a-side", "7v7": "7-a-side", "9v9": "9-a-side", "11v11": "11-a-side" };
const ARROW_KINDS = ["pass", "run", "dribble"];
const TONES = ["bad", "good", "info"];

const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const okXY = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === "number" && Number.isFinite(v));
const xy = (p) => [r1(clamp(p[0], 0, 100)), r1(clamp(p[1], 0, 100))];
const txt = (s, max) => String(s ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
export const newFilmId = () => `f${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 5)}`;

// ---- starting shapes ----
const XS = { 1: [50], 2: [32, 68], 3: [18, 50, 82], 4: [14, 38, 62, 86], 5: [10, 30, 50, 70, 90], 6: [10, 26, 42, 58, 74, 90] };
const YS = { 1: [36], 2: [22, 50], 3: [20, 39, 58], 4: [18, 34, 50, 64], 5: [17, 30, 43, 55, 67] };
export function linesOf(format, formation) {
  return parseFormation(formation, format) || parseFormation(FORMATS[format]?.formations[0] || "2-3-1", format) || [2, 3, 1];
}
// Where everyone stands at the start: { key: [x, y] }.
export function baseShape(format, formation) {
  const lines = linesOf(format, formation), n = lines.length, out = { gk: [50, 5] };
  lines.forEach((k, line) => {
    let xs = XS[k] || XS[6];
    if (line === 0 && k === 3) xs = [25, 50, 75];
    if (line === 0 && k === 2) xs = [30, 70];
    if (line === n - 1 && k === 2) xs = [38, 62];
    for (let j = 0; j < k; j++) out[`l${line}p${j}`] = [xs[j], YS[n][line]];
  });
  return out;
}
// The other team: the format's usual shape, turned round to face us.
export function oppShape(format) {
  const s = baseShape(format, OPP_FORM[format] || "2-3-1"), out = {};
  for (const [k, p] of Object.entries(s)) out[`o${k}`] = [r1(100 - p[0]), r1(100 - p[1])];
  return out;
}
// Where everyone stands as the ball moves up the pitch, from the junior coaching guides' main moments:
// build: our goal kick, building from the back (defenders split wide, the team spreads out);
// mid: the ball in the middle third (the whole team steps up together);
// att: the ball in their half (wide players high and wide, support behind the ball);
// box: the final ball into their box (runners in the box, the rest close behind);
// def: they have the ball in our half (everyone back behind the ball, close together).
// Returns our players and theirs: { key: [x, y] }.
const PHASE = {
  build: { y: [12, 50], w: 1.15, gk: 4, fb: 10 },
  mid: { y: [30, 70], w: 1.05, gk: 12, fb: 9 },
  att: { y: [44, 84], w: 1.1, gk: 20, fb: 8, wide: true },
  box: { y: [50, 91], w: 0.95, gk: 24, fb: 5, wide: true },
  def: { y: [13, 44], w: 0.72, gk: 5, fb: 1, shift: -6 },
};
const OPP_PHASE = { build: { y: [80, 34], w: 0.95 }, mid: { y: [86, 54], w: 0.85 }, att: { y: [92, 64], w: 0.8 }, box: { y: [95, 74], w: 0.65 }, def: { y: [64, 24], w: 1 } };
export const PHASES = Object.keys(PHASE);
function linesAt(lines, y, w, opts, mirror) {
  const n = lines.length, out = {};
  lines.forEach((k, line) => {
    let xs = XS[k] || XS[6];
    if (line === 0 && k === 3) xs = [25, 50, 75];
    if (line === 0 && k === 2) xs = [30, 70];
    if (line === n - 1 && k === 2) xs = [38, 62];
    const ly = n === 1 ? y[0] : y[0] + (line * (y[1] - y[0])) / (n - 1);
    for (let j = 0; j < k; j++) {
      let x = 50 + (xs[j] - 50) * w + (opts.shift || 0), yy = ly;
      const outside = k >= 3 && (j === 0 || j === k - 1);
      if (line === 0 && k >= 4 && outside) yy += opts.fb || 0; // full backs push on
      if (line === 0 && k === 3 && outside && opts.fb) yy += opts.fb * 0.3;
      if (line === 0 && k === 2 && opts.split) x = j ? 88 : 12;
      if (line > 0 && outside && opts.wide) x = j ? 91 : 9; // wide players hug the touchline
      if (mirror) { x = 100 - x; yy = 100 - yy; }
      out[`l${line}p${j}`] = [r1(clamp(x, 3, 97)), r1(clamp(yy, 2, 98))];
    }
  });
  return out;
}
export function phaseShape(format, formation, phase) {
  const P = PHASE[phase] || PHASE.mid, O = OPP_PHASE[phase] || OPP_PHASE.mid;
  const ours = linesAt(linesOf(format, formation), P.y, P.w, { ...P, split: phase === "build" }, false);
  ours.gk = [50 + (P.shift || 0) * 0.3, P.gk];
  const them = linesAt(linesOf(format, OPP_FORM[format] || "2-3-1"), [100 - O.y[0], 100 - O.y[1]], O.w, { shift: -4 }, true);
  const out = { ...ours };
  for (const [k, v] of Object.entries(them)) out[`o${k}`] = v;
  out.ogk = [50, phase === "def" ? 90 : 96];
  return out;
}

// Every key in a film, ours then theirs, with a name for each (for the editor and the AI).
export function filmKeys(format, formation) {
  const ours = positionsFor(linesOf(format, formation)).map((p) => ({ key: p.key, name: p.name, abbr: p.abbr, us: true }));
  const theirs = positionsFor(linesOf(format, OPP_FORM[format] || "2-3-1")).map((p) => ({ key: `o${p.key}`, name: `Their ${p.name.toLowerCase()}`, abbr: p.abbr, us: false }));
  return [...ours, ...theirs];
}

// ---- checking a film from anywhere (saved, the AI, the club's list) ----
export function cleanFilm(raw, want = {}) {
  let f = raw;
  if (typeof f === "string") { if (!f || f.length > FILM_MAX.text * 2) return null; try { f = JSON.parse(f); } catch { return null; } }
  if (!isObj(f)) return null;
  const format = FORMATS[want.format] ? want.format : FORMATS[f.format] ? f.format : "";
  if (!format) return null;
  const formation = parseFormation(want.formation, format) ? want.formation : parseFormation(f.formation, format) ? f.formation : "";
  if (!formation) return null;
  const keys = new Set(filmKeys(format, formation).map((k) => k.key));
  const who = (v) => (typeof v === "string" && keys.has(v) ? v : okXY(v) ? xy(v) : null);
  const keyList = (l, max) => [...new Set((Array.isArray(l) ? l : []).filter((k) => typeof k === "string" && keys.has(k)))].slice(0, max);
  const scenes = (Array.isArray(f.scenes) ? f.scenes : []).filter(isObj).slice(0, FILM_MAX.scenes).map((s) => {
    const out = { tag: txt(s.tag, FILM_MAX.tag), head: txt(s.head, FILM_MAX.head), sub: txt(s.sub, FILM_MAX.sub), say: txt(s.say, FILM_MAX.say) };
    if (okXY(Array.isArray(s.cam) ? s.cam.slice(0, 2) : null) && s.cam.length === 3 && Number.isFinite(s.cam[2])) out.cam = [r1(clamp(s.cam[0], 0, 100)), r1(clamp(s.cam[1], 0, 100)), r1(clamp(s.cam[2], 1, 3))];
    if (s.reset === true) out.reset = true;
    const pos = {};
    if (isObj(s.pos)) for (const [k, p] of Object.entries(s.pos)) if (keys.has(k) && okXY(p)) pos[k] = xy(p);
    if (Object.keys(pos).length) out.pos = pos;
    const ball = who(s.ball); if (ball) out.ball = ball;
    const hi = keyList(s.hi, FILM_MAX.hi); if (hi.length) out.hi = hi;
    const bad = keyList(s.bad, FILM_MAX.hi); if (bad.length) out.bad = bad;
    const dim = keyList(s.dim, 22); if (dim.length) out.dim = dim;
    const tags = {};
    if (isObj(s.tags)) for (const [k, v] of Object.entries(s.tags)) { const t = txt(v, FILM_MAX.label); if (keys.has(k) && t && Object.keys(tags).length < FILM_MAX.hi) tags[k] = t; }
    if (Object.keys(tags).length) out.tags = tags;
    const word = (w) => txt(w, 24).replace(/[^\p{L}\p{N}'-]/gu, "");
    const arrows = (Array.isArray(s.arrows) ? s.arrows : []).filter(isObj).map((a) => ({ k: ARROW_KINDS.includes(a.k) ? a.k : "pass", a: who(a.a), b: who(a.b), ...(word(a.at) ? { at: word(a.at) } : {}) }))
      .filter((a) => a.a && a.b && JSON.stringify(a.a) !== JSON.stringify(a.b)).slice(0, FILM_MAX.arrows);
    if (arrows.length) out.arrows = arrows;
    const zones = (Array.isArray(s.zones) ? s.zones : []).filter((z) => isObj(z) && Array.isArray(z.r) && z.r.length === 4 && z.r.every((v) => typeof v === "number" && Number.isFinite(v))).map((z) => {
      const r = z.r.map((v) => r1(clamp(v, 0, 100)));
      return { r: [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])], t: TONES.includes(z.t) ? z.t : "info", label: txt(z.label, FILM_MAX.label) };
    }).filter((z) => z.r[2] - z.r[0] >= 2 && z.r[3] - z.r[1] >= 2).slice(0, FILM_MAX.zones);
    if (zones.length) out.zones = zones;
    if (s.opp === false) out.opp = false;
    if (s.moves === true) out.moves = true;
    const cue = {};
    if (isObj(s.cue)) for (const [k, v] of Object.entries(s.cue)) { const w = word(v); if (keys.has(k) && w && Object.keys(cue).length < 22) cue[k] = w; }
    if (Object.keys(cue).length) out.cue = cue;
    if (word(s.go)) out.go = word(s.go);
    if (s.areas === true) out.areas = true; else { const ar = keyList(s.areas, 22); if (ar.length) out.areas = ar; }
    return out;
  }).filter((s) => s.head || s.say);
  if (!scenes.length) return null;
  const film = { v: 1, id: /^[a-z0-9]{4,16}$/.test(String(f.id || "")) ? f.id : newFilmId(), title: txt(f.title, FILM_MAX.title) || `The ${formation}`,
    where: txt(f.where, FILM_MAX.where), format, formation, scenes };
  const moment = txt(f.moment, 40); if (moment) film.moment = moment;
  if (typeof f.from === "string" && /^club:[0-9v]+:[0-9-]+(:[a-z]+)?$/.test(f.from)) film.from = f.from;
  return film;
}
export const filmText = (f) => { const c = cleanFilm(f); return c ? JSON.stringify(c) : ""; };

// ---- working out every scene: where everyone is, the ball, the camera ----
export const MOVE = { at: 0.5, dur: 2.1, cued: 1.6 };
const norm = (w) => String(w || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
// Which word of the narration a cue means: the first word that starts with it, or -1.
export function wordIndex(say, w) {
  const n = norm(w); if (!n) return -1;
  return sayWords(say).words.findIndex((x) => norm(x).startsWith(n));
} // when the team's moves start and how long they take
export function resolveFilm(film) {
  const base = { ...baseShape(film.format, film.formation), ...oppShape(film.format) };
  let pos = { ...base }, ball = [50, 8], holder = "";
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 7;
  return film.scenes.map((s) => {
    const before = { ...pos };
    if (s.reset) pos = { ...base };
    pos = { ...pos, ...(s.pos || {}) };
    // The player on the ball keeps it while the team moves.
    if (holder && pos[holder] && !s.reset) ball = nudge(pos[holder]);
    // Arrows happen one after another. A key means wherever that player is at that moment.
    let t0 = s.moves ? MOVE.at + MOVE.dur * 0.7 : 0.85, cur = [...ball], carried = false;
    const arrows = (s.arrows || []).map((a) => {
      const start = typeof a.a === "string" ? pos[a.a] || [50, 50] : a.a, end = typeof a.b === "string" ? pos[a.b] || start : a.b;
      const ar = { k: a.k, a: [...start], b: [...end], t0, dur: a.k === "pass" ? 0.7 : 1.1, atIdx: wordIndex(s.say, a.at || (a === s.arrows[0] ? s.go : "") || (typeof a.a === "string" && a.k !== "pass" ? s.cue?.[a.a] : "")) };
      if (typeof a.a === "string" && a.k !== "pass") { ar.mover = a.a; pos[a.a] = [...end]; }
      if (a.k !== "run" && near(start, cur)) {
        ar.carry = true; carried = true;
        cur = a.k === "dribble" ? nudge(end) : typeof a.b === "string" ? nudge(end) : [...end];
        holder = a.k === "dribble" ? (typeof a.a === "string" ? a.a : "") : typeof a.b === "string" ? a.b : "";
      }
      t0 += ar.dur * 0.8;
      return ar;
    });
    // The team moving together: a run arrow for each of our players who moves a fair way.
    if (s.moves) {
      const movers = new Set(arrows.filter((x) => x.mover).map((x) => x.mover));
      for (const [k, p] of Object.entries(pos)) {
        if (k.startsWith("o") || movers.has(k)) continue;
        const was = before[k] || p;
        if (Math.hypot(p[0] - was[0], p[1] - was[1]) > 5) {
          const atIdx = wordIndex(s.say, s.cue?.[k]);
          arrows.unshift({ k: "run", a: [...was], b: [...p], t0: MOVE.at, dur: atIdx >= 0 ? MOVE.cued : MOVE.dur, mover: k, team: true, atIdx });
        }
      }
    }
    if (s.ball) { ball = typeof s.ball === "string" ? nudge(pos[s.ball] || cur) : s.ball; holder = typeof s.ball === "string" ? s.ball : ""; }
    else if (carried) ball = cur;
    else if (s.reset) holder = "";
    const ours = Object.keys(pos).filter((k) => !k.startsWith("o"));
    const areas = s.areas === true ? ours : Array.isArray(s.areas) ? s.areas : [];
    return { s, pos: { ...pos }, ball: [...ball], ballEnd: carried ? cur : null, end: t0, cam: s.cam || [50, 50, 1], arrows, opp: s.opp !== false, areas, mvAt: s.moves ? MOVE.at : 0, mvDur: s.moves ? MOVE.dur : 1 };
  });
}
const nudge = (p) => [r1(clamp(p[0] + 1.2, 0, 100)), r1(clamp(p[1] + 1.6, 0, 100))];

// ---- words: what's shown as captions and what the voice says ----
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
function spoken(word) {
  const m = /^([("'“‘]*)(.*?)([)"'”’.,!?;:]*)$/.exec(word);
  let [, pre, core, post] = m || ["", "", word, ""];
  if (/^\d(-\d){1,4}$/.test(core)) core = core.split("-").map((d) => ONES[+d]).join(" ");
  else if (/^\d{1,2}v\d{1,2}$/i.test(core)) core = core.split(/v/i).map((d) => ONES[+d] || d).join(" v ");
  else if (/^(\d{1,2})-a-side$/i.test(core)) core = `${ONES[+core.split("-")[0]] || core}-a-side`;
  return pre + core + post;
}
export function sayWords(text) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  let at = 0;
  const starts = [], parts = words.map((w) => { const s = spoken(w); starts.push(at); at += s.length + 1; return s; });
  return { words, speech: parts.join(" "), starts };
}
const SECS_PER_WORD = 0.37;
export const sceneSecs = (s) => Math.max(3.2, sayWords(s.say).words.length * SECS_PER_WORD + 0.7);
// How long a scene's moves take to draw: players move for a second, then each arrow in turn.
export const animSecs = (s) => (s.moves ? 0.5 + 2.1 * 0.7 : 0.85) + (s.arrows || []).reduce((t, a) => t + (a.k === "pass" ? 0.7 : 1.1) * 0.8, 0) + (s.moves ? 1.2 : 0.6);
export const filmSecs = (film) => Math.round(film.scenes.reduce((a, s) => a + Math.max(sceneSecs(s), animSecs(s)) + 0.35, 0));
export const filmWords = (film) => film.scenes.reduce((a, s) => a + sayWords(s.say).words.length, 0);
export function secsWords(n) {
  const s = Math.max(1, Math.round(n));
  return s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`;
}

// ---- the voice: the device's own speech, Australian if it has one, otherwise British ----
const MUTE_KEY = "lusc.filmMute";
const synth = () => (typeof window !== "undefined" && window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function" ? window.speechSynthesis : null);
const store = { get: (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch {} } };
// The club's videos use one voice: a British man. Each device has its own voices, so pick the best
// British male voice it has: Daniel or Arthur (iPhone, iPad, Mac), Google UK English Male (Chrome),
// Microsoft Ryan, Thomas or George (Edge and Windows). With none of those, any British voice, then any English.
const MALE_GB = /\b(daniel|arthur|oliver|ryan|thomas|george|alfie|elliot|ethan|noah|harry|malcolm|rhys|male)\b/i;
const FEMALE = /\b(female|serena|kate|stephanie|martha|libby|sonia|maisie|hazel|susan|fiona|moira|karen|samantha|victoria|tessa|zira|catherine|natasha|heera|veena)\b/i;
const langOf = (v) => String(v?.lang || "").replace("_", "-").toLowerCase();
export function bestVoice(voices) {
  const score = (v) => {
    const lang = langOf(v);
    if (!lang.startsWith("en")) return -1;
    if (/novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|organ|jester|superstar|wobble|albert|fred|junior|ralph|grandpa|grandma|rocko|shelley|sandy|flo|eddy|reed/i.test(v.name)) return -1;
    let n = lang === "en-gb" ? 100 : 10;
    if (MALE_GB.test(v.name) && !FEMALE.test(v.name)) n += 60;
    if (FEMALE.test(v.name)) n -= 40;
    if (/natural|online|premium|enhanced|neural/i.test(v.name)) n += 15;
    return n;
  };
  return [...(voices || [])].filter((v) => score(v) > 0).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name))[0] || null;
}
export const chosenVoice = () => { const s = synth(); return s ? bestVoice(s.getVoices()) : null; };
export const isMaleGB = (v) => !!v && langOf(v) === "en-gb" && MALE_GB.test(v.name) && !FEMALE.test(v.name);
const muted = () => store.get(MUTE_KEY) === "1";
if (synth()) { try { synth().getVoices(); synth().addEventListener?.("voiceschanged", () => document.querySelectorAll(".film[data-mounted]").forEach((el) => players.get(el)?.voiceInfo())); } catch {} }

// ---- drawing: our own simple 3D camera over the pitch ----
const TILT = 0.98; // about 56 degrees down from level
export class Cam {
  constructor(format, w, h) {
    [this.Wm, this.Lm] = PITCH_M[format] || PITCH_M["7v7"];
    this.w = w; this.h = h;
    this.F = h * 1.15;
    this.vp = { top: h * 0.28, bottom: h * 0.985, left: w * 0.02, right: w * 0.98 };
    this.ox = w / 2; this.oy = (this.vp.top + this.vp.bottom) / 2;
    this.k = this.Lm / 48; // players are drawn a bit larger than life, so they show up on small screens
    this.dFit = this.fit();
  }
  set(cx, cy, z) { this.fx = (cx / 100 - 0.5) * this.Wm; this.fz = (cy / 100) * this.Lm; this.d = this.dFit / z; }
  fit() {
    let lo = 5, hi = 3000;
    for (let i = 0; i < 40; i++) {
      const d = (lo + hi) / 2; this.fx = 0; this.fz = this.Lm / 2; this.d = d;
      const pts = [[0, 0], [100, 0], [0, 100], [100, 100]].map((p) => this.p(p[0], p[1], 0));
      const ok = pts.every((q) => q && q.x >= this.vp.left && q.x <= this.vp.right && q.y >= this.vp.top && q.y <= this.vp.bottom);
      if (ok) hi = d; else lo = d;
    }
    return hi;
  }
  // A pitch point (x, y percentages) at height hm metres, on the screen. s is pixels per metre there.
  p(x, y, hm = 0) {
    const X = (x / 100 - 0.5) * this.Wm, Z = (y / 100) * this.Lm;
    const sn = Math.sin(TILT), cs = Math.cos(TILT);
    const vx = X - this.fx, vy = hm - this.d * sn, vz = Z - (this.fz - this.d * cs);
    const zc = -vy * sn + vz * cs, yc = vy * cs + vz * sn;
    if (zc < 0.5) return null;
    return { x: this.ox + (this.F * vx) / zc, y: this.oy - (this.F * yc) / zc, s: this.F / zc };
  }
  // A point from metres, for markings.
  pm(X, Z, hm = 0) { return this.p((X / this.Wm + 0.5) * 100, (Z / this.Lm) * 100, hm); }
}

const C = { us: ["#ff6b4a", "#e92929", "#9e1414"], them: ["#aab2bb", "#7b838c", "#4a5058"], line: "rgba(255,255,255,.2)", hot: "#ff5a36", bad: "#ff4f8b" };
function poly(ctx, pts) { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); }
function drawPitch(ctx, cam) {
  const { Wm, Lm } = cam;
  const corner = (X, Z) => cam.pm(X, Z);
  const g = ctx.createLinearGradient(0, cam.vp.top, 0, cam.h);
  g.addColorStop(0, "#0d120f"); g.addColorStop(1, "#18211b");
  const out = [corner(-Wm / 2 - 3, -4), corner(Wm / 2 + 3, -4), corner(Wm / 2 + 3, Lm + 4), corner(-Wm / 2 - 3, Lm + 4)];
  if (out.every(Boolean)) { poly(ctx, out); ctx.fillStyle = g; ctx.fill(); }
  const bands = 10;
  for (let i = 0; i < bands; i += 2) {
    const z0 = (Lm * i) / bands, z1 = (Lm * (i + 1)) / bands;
    const q = [corner(-Wm / 2, z0), corner(Wm / 2, z0), corner(Wm / 2, z1), corner(-Wm / 2, z1)];
    if (q.every(Boolean)) { poly(ctx, q); ctx.fillStyle = "rgba(255,255,255,.018)"; ctx.fill(); }
  }
  ctx.strokeStyle = C.line; ctx.lineWidth = Math.max(1, cam.h / 520);
  const seg = (pts) => { const q = pts.map((p) => corner(p[0], p[1])); if (q.every(Boolean)) { poly(ctx, q); ctx.stroke(); } };
  const rect = (x0, z0, x1, z1) => seg([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]]);
  rect(-Wm / 2, 0, Wm / 2, Lm);
  seg([[-Wm / 2, Lm / 2], [Wm / 2, Lm / 2]]);
  const circle = (cx, cz, r, a0 = 0, a1 = Math.PI * 2) => {
    const pts = []; for (let i = 0; i <= 48; i++) { const a = a0 + ((a1 - a0) * i) / 48; pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
    seg(pts);
  };
  const cr = Wm * 0.135; circle(0, Lm / 2, cr);
  const bw = Wm * 0.59, bd = Lm * 0.157, gw = Wm * 0.27, gd = Lm * 0.052;
  for (const end of [0, Lm]) {
    const dir = end === 0 ? 1 : -1;
    seg([[-bw / 2, end], [-bw / 2, end + dir * bd], [bw / 2, end + dir * bd], [bw / 2, end]]);
    seg([[-gw / 2, end], [-gw / 2, end + dir * gd], [gw / 2, end + dir * gd], [gw / 2, end]]);
    const goal = Wm * 0.108;
    const a = cam.pm(-goal / 2, end), b = cam.pm(goal / 2, end), a2 = cam.pm(-goal / 2, end, 2.2), b2 = cam.pm(goal / 2, end, 2.2);
    if (a && b && a2 && b2) { ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.45)"; poly(ctx, [a, a2, b2, b]); ctx.stroke(); ctx.restore(); }
  }
}
function ringPts(cam, x, y, rm) {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const q = cam.p(x + ((rm * Math.cos(a)) / cam.Wm) * 100, y + ((rm * Math.sin(a)) / cam.Lm) * 100);
    if (!q) return null; pts.push(q);
  }
  return pts;
}
function drawRing(ctx, cam, p, tone, alpha, pulse) {
  const pts = ringPts(cam, p[0], p[1], (1.3 + pulse * 0.3) * cam.k); if (!pts) return;
  const col = tone === "bad" ? C.bad : C.hot;
  ctx.save(); ctx.globalAlpha = alpha;
  poly(ctx, pts); ctx.closePath();
  ctx.fillStyle = tone === "bad" ? "rgba(255,79,139,.22)" : "rgba(255,90,54,.22)"; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.stroke();
  ctx.restore();
}
function drawPlayer(ctx, cam, p, us, alpha) {
  const g = cam.p(p[0], p[1]), h = cam.p(p[0], p[1], 2.5 * cam.k); if (!g || !h) return;
  const s = g.s, rw = Math.max(2.6, s * 0.42 * cam.k), col = us ? C.us : C.them;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(g.x, g.y, rw * 1.7, rw * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  const top = h.y + rw * 0.9, grad = ctx.createLinearGradient(g.x - rw, 0, g.x + rw, 0);
  grad.addColorStop(0, col[0]); grad.addColorStop(0.55, col[1]); grad.addColorStop(1, col[2]);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(g.x - rw, g.y - rw * 0.3); ctx.lineTo(g.x - rw, top); ctx.arc(g.x, top, rw, Math.PI, 0); ctx.lineTo(g.x + rw, g.y - rw * 0.3); ctx.ellipse(g.x, g.y - rw * 0.3, rw, rw * 0.4, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(h.x, h.y - rw * 0.35, rw * 0.78, 0, Math.PI * 2); ctx.fill();
  if (us) { ctx.shadowColor = C.hot; ctx.shadowBlur = 6; ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(g.x - rw * 0.5, top, rw * 0.35, (g.y - top) * 0.7); }
  ctx.restore();
}
function drawBall(ctx, cam, p) {
  const g = cam.p(p[0], p[1]), b = cam.p(p[0], p[1], 0.3 * cam.k); if (!g || !b) return;
  const r = Math.max(2.4, g.s * 0.3 * cam.k);
  ctx.save(); ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.beginPath(); ctx.ellipse(g.x, g.y, r * 1.3, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.shadowColor = "#fff"; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function arrowPath(a) {
  const [x0, y0] = a.a, [x1, y1] = a.b, pts = [];
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const bend = a.k === "run" ? Math.min(8, len * 0.18) : 0;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, w = a.k === "dribble" ? Math.sin(t * Math.PI * 7) * 1.1 * Math.sin(t * Math.PI) : 0, b = 4 * t * (1 - t) * bend;
    pts.push([x0 + dx * t + nx * (b + w), y0 + dy * t + ny * (b + w)]);
  }
  return pts;
}
function drawArrow(ctx, cam, a, prog, alpha) {
  if (prog <= 0) return;
  const pts = arrowPath(a).map((p) => cam.p(p[0], p[1])); if (pts.some((q) => !q)) return;
  const n = Math.max(2, Math.ceil(prog * (pts.length - 1)) + 1), part = pts.slice(0, n);
  ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = a.k === "pass" ? "#ffffff" : "rgba(255,255,255,.85)"; ctx.lineWidth = Math.max(1.6, (part[0].s + part[part.length - 1].s) * 0.07);
  if (a.k === "run") ctx.setLineDash([ctx.lineWidth * 2.6, ctx.lineWidth * 2.2]);
  ctx.shadowColor = "rgba(255,255,255,.6)"; ctx.shadowBlur = 6;
  poly(ctx, part); ctx.stroke();
  if (prog > 0.92) {
    const e = part[part.length - 1], f = part[Math.max(0, part.length - 4)], ang = Math.atan2(e.y - f.y, e.x - f.x), hs = Math.max(6, e.s * 0.9);
    ctx.setLineDash([]); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath();
    ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - hs * Math.cos(ang - 0.45), e.y - hs * Math.sin(ang - 0.45)); ctx.lineTo(e.x - hs * Math.cos(ang + 0.45), e.y - hs * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawZone(ctx, cam, z, alpha) {
  const [x0, y0, x1, y1] = z.r, q = [cam.p(x0, y0), cam.p(x1, y0), cam.p(x1, y1), cam.p(x0, y1)];
  if (q.some((v) => !v)) return;
  const col = z.t === "bad" ? [255, 79, 139] : z.t === "good" ? [255, 90, 54] : [255, 255, 255];
  ctx.save(); ctx.globalAlpha = alpha;
  poly(ctx, q); ctx.closePath(); ctx.fillStyle = `rgba(${col},.16)`; ctx.fill();
  ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = `rgba(${col},.75)`; ctx.stroke();
  if (z.label) {
    const c = cam.p((x0 + x1) / 2, (y0 + y1) / 2);
    if (c) { const size = clamp(c.s * 3.2, 16, 46); ctx.setLineDash([]); ctx.font = `${size}px Anton, Impact, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = `rgba(${col},.75)`; ctx.fillText(z.label.toUpperCase(), c.x, c.y); }
  }
  ctx.restore();
}
function drawTag(ctx, cam, p, text, tone, alpha) {
  const h = cam.p(p[0], p[1], 3.9 * cam.k); if (!h) return;
  const size = clamp(h.s * 1.1 * cam.k, 10, 16);
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = `${size}px Anton, Impact, sans-serif`;
  const t = text.toUpperCase(), w = ctx.measureText(t).width + size * 0.9, ht = size * 1.45;
  ctx.fillStyle = tone === "bad" ? C.bad : C.hot; ctx.fillRect(h.x - w / 2, h.y - ht, w, ht);
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, h.x, h.y - ht / 2 + 0.5);
  ctx.restore();
}

// When each arrow (and each player's move) starts, given wt(i): the second, from the start of the
// scene, at which the voice says word i (Infinity if it hasn't yet). Arrows without a cue follow each other.
export function timeline(fr, wt = estimateWords(fr)) {
  let t = fr.mvAt ? MOVE.at + MOVE.dur * 0.7 : 0.85, done = fr.mvAt ? MOVE.at + MOVE.dur : 1;
  const arrows = fr.arrows.map((ar) => {
    let t0;
    if (ar.team) t0 = ar.atIdx >= 0 ? wt(ar.atIdx) : MOVE.at;
    else { t0 = ar.atIdx >= 0 ? Math.max(wt(ar.atIdx), 0.3) : t; if (Number.isFinite(t0)) t = t0 + ar.dur * 0.8; }
    if (Number.isFinite(t0)) done = Math.max(done, t0 + ar.dur);
    return { ...ar, t0 };
  });
  return { arrows, done: done + 0.3 };
}
// Word times when the voice gives none: spread evenly over the scene's spoken length.
export function estimateWords(fr) {
  const n = sayWords(fr.s.say).words.length, per = sceneSecs(fr.s) / Math.max(1, n + 1.5);
  return (i) => 0.25 + i * per;
}

// Draw one moment of a scene: e seconds after it started, moving from where things were (from).
export function drawFrame(ctx, cam, fr, { from = null, ballFrom = null, camFrom = null, e = 99, now = 0, wt = null } = {}) {
  const tl = timeline(fr, wt || estimateWords(fr));
  const mv = ease((e - (fr.mvAt || 0)) / (fr.mvDur || 1)), ce = ease(e / 1.3);
  camFrom = camFrom || fr.cam;
  const cx = lerp(camFrom[0], fr.cam[0], ce), cy = lerp(camFrom[1], fr.cam[1], ce), cz = Math.exp(lerp(Math.log(camFrom[2]), Math.log(fr.cam[2]), ce));
  cam.set(cx, cy, cz);
  ctx.clearRect(0, 0, cam.w, cam.h);
  ctx.fillStyle = "#0b0d0c"; ctx.fillRect(0, 0, cam.w, cam.h);
  drawPitch(ctx, cam);
  const a = (t0, d = 0.4) => clamp((e - t0) / d, 0, 1);
  const arrows = tl.arrows.map((ar) => ({ ...ar, pr: Number.isFinite(ar.t0) ? ease(a(ar.t0, ar.dur)) : 0 }));
  const pos = {};
  for (const [k, p] of Object.entries(fr.pos)) pos[k] = from?.[k] ? lerpP(from[k], p, mv) : p;
  const along = (ar) => { const pts = arrowPath(ar); return pts[Math.round(ar.pr * (pts.length - 1))]; };
  // A player waits on their spot until their move starts (on their word), then runs along their arrow.
  for (const ar of arrows) if (ar.mover) { const was = from?.[ar.mover] || ar.a; pos[ar.mover] = e < ar.t0 ? (ar.team ? was : lerpP(was, ar.a, mv)) : along(ar); }
  // A player's circle, label and area show up when their move starts (on their word).
  const startOf = {}; for (const ar of arrows) if (ar.mover && ar.team) startOf[ar.mover] = ar.t0;
  const from0 = (k, d) => (startOf[k] === undefined ? d : startOf[k]);
  for (const z of fr.s.zones || []) drawZone(ctx, cam, z, a(0.3, 0.5));
  if (fr.areas.length) { const sp = spacing(fr.pos); for (const k of fr.areas) if (pos[k]) drawArea(ctx, cam, pos[k], sp[k], a(from0(k, 0.2), 0.6)); }
  const pulse = (Math.sin(now / 260) + 1) / 2;
  for (const k of fr.s.hi || []) if (pos[k]) drawRing(ctx, cam, pos[k], "hot", a(from0(k, 0.5)), pulse);
  for (const k of fr.s.bad || []) if (pos[k]) drawRing(ctx, cam, pos[k], "bad", a(from0(k, 0.5)), pulse);
  // The ball follows the passes and dribbles in turn, then settles where the scene says.
  let ball;
  const carries = arrows.filter((ar) => ar.carry);
  if (!carries.length) ball = lerpP(ballFrom || fr.ball, fr.ball, mv);
  else {
    const first = carries[0], last = carries[carries.length - 1];
    if (e < first.t0) ball = lerpP(ballFrom || first.a, first.a, mv);
    else {
      for (const ar of carries) if (e >= ar.t0) ball = ar.k === "dribble" ? nudge(along(ar)) : along(ar);
      const after = last.t0 + last.dur;
      if (e > after && fr.ballEnd) ball = lerpP(fr.ballEnd, fr.ball, ease((e - after) / 0.5));
    }
  }
  const order = Object.keys(pos).filter((k) => fr.opp || !k.startsWith("o")).sort((p, q) => pos[q][1] - pos[p][1]);
  for (const k of order) drawPlayer(ctx, cam, pos[k], !k.startsWith("o"), (fr.s.dim || []).includes(k) ? 0.28 : 1);
  for (const ar of arrows) drawArrow(ctx, cam, ar, ar.pr, ar.team ? 0.6 : 1);
  drawBall(ctx, cam, ball);
  for (const [k, t] of Object.entries(fr.s.tags || {})) if (pos[k]) drawTag(ctx, cam, pos[k], t, (fr.s.bad || []).includes(k) ? "bad" : "hot", a(from0(k, 0.6) + 0.1));
  return { pos, ball, cam: [cx, cy, cz], done: tl.done };
}

// The patch each player covers: half the gap to the nearest teammate across and along the pitch.
function spacing(pos) {
  const ours = Object.entries(pos).filter(([k]) => !k.startsWith("o")), out = {};
  for (const [k, p] of ours) {
    let dx = 40, dy = 40;
    for (const [q, r] of ours) {
      if (q === k) continue;
      const ax = Math.abs(r[0] - p[0]), ay = Math.abs(r[1] - p[1]);
      if (ay < 8 && ax < dx) dx = ax;
      if (ax < 20 && ay < dy && ay >= 6) dy = ay;
    }
    out[k] = k === "gk" ? [10, 5] : [clamp(dx * 0.5, 7, 22), clamp(dy * 0.5, 6, 13)];
  }
  return out;
}
function drawArea(ctx, cam, p, sz, alpha) {
  const [w, h] = sz || [10, 8];
  const q = [cam.p(p[0] - w, p[1] - h), cam.p(p[0] + w, p[1] - h), cam.p(p[0] + w, p[1] + h), cam.p(p[0] - w, p[1] + h)];
  if (q.some((v) => !v)) return;
  ctx.save(); ctx.globalAlpha = alpha;
  poly(ctx, q); ctx.closePath(); ctx.fillStyle = "rgba(255,90,54,.12)"; ctx.fill();
  ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,120,90,.55)"; ctx.stroke();
  ctx.restore();
}

// ---- the player on the page ----
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const lerpP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const players = new WeakMap();
let speaking = null; // the player whose voice is on, so only one talks at a time

// The markup for a video. The player starts itself once the markup is on the page.
export function filmPlayerHTML(film, { label = "" } = {}) {
  const f = cleanFilm(film); if (!f) return "";
  const secs = filmSecs(f);
  return `<div class="film" data-film="${esc(JSON.stringify(f))}" aria-label="${esc(label || f.title)}">
    <div class="film-stage">
      <canvas class="film-canvas" role="img" aria-label="${esc(`Animated pitch for ${f.title}`)}"></canvas>
      <div class="film-top"><span class="film-format">${esc(FORMAT_WORDS[f.format] || f.format)}: the ${esc(f.formation)}${f.where && f.where !== "How it works" ? ` · ${esc(f.where)}` : ""}</span>
        <span class="film-tag"></span><span class="film-head"></span><span class="film-sub"></span></div>
      <div class="film-cap" aria-hidden="true"></div>
      <button type="button" class="film-big" data-fact="play" aria-label="Play the video"><span>▶</span></button>
    </div>
    <div class="film-bar">
      <button type="button" class="film-btn" data-fact="toggle" aria-label="Play">▶</button>
      <button type="button" class="film-btn" data-fact="restart" aria-label="Start again">↺</button>
      <div class="film-dots" role="group" aria-label="Chapters">${f.scenes.map((s, i) => `<button type="button" data-fact="go" data-i="${i}" title="${esc(s.head || `Part ${i + 1}`)}" aria-label="${esc(`Part ${i + 1}: ${s.head || ""}`)}"></button>`).join("")}</div>
      <button type="button" class="film-btn" data-fact="mute" aria-pressed="false" aria-label="Sound">🔊</button>
    </div>
    <div class="film-info"><span class="fine film-len">About ${esc(secsWords(secs))}</span> <span class="fine film-voice"></span></div>
    <details class="film-words"><summary>Read the words</summary><ol>${f.scenes.map((s) => `<li>${s.head ? `<strong>${esc(s.head)}.</strong> ` : ""}${esc(s.say)}</li>`).join("")}</ol></details>
  </div>`;
}

class Player {
  constructor(el) {
    this.el = el;
    this.film = cleanFilm(JSON.parse(el.dataset.film || "null"));
    this.frames = this.film ? resolveFilm(this.film) : [];
    this.canvas = el.querySelector(".film-canvas");
    this.ctx = this.canvas?.getContext?.("2d");
    if (!this.ctx || !this.film) throw new NoCanvas();
    this.i = 0; this.start = 0; this.playing = false; this.word = -1; this.wordAt = 0; this.queue = [];
    this.from = null; this.camFrom = null; this.ballFrom = null; this.drawn = null; this.timer = 0; this.raf = 0;
    this.size();
    if (typeof ResizeObserver === "function") { this.ro = new ResizeObserver(() => { this.size(); this.paint(); }); this.ro.observe(this.canvas); }
    this.voiceInfo(); this.muteInfo();
    this.show(0, true);
    if (document.fonts?.load) document.fonts.load("20px Anton").then(() => this.paint()).catch(() => {});
  }
  size() {
    const r = this.canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(200, Math.round(r.width || 360)), h = Math.max(250, Math.round(r.height || 450));
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) { this.canvas.width = w * dpr; this.canvas.height = h * dpr; }
    this.dpr = dpr; this.cam = new Cam(this.film?.format, w, h);
  }
  voiceInfo() {
    const box = this.el.querySelector(".film-voice"); if (!box) return;
    if (!synth()) { box.textContent = "· This browser can't read it aloud, so follow the captions."; return; }
    const v = chosenVoice();
    box.textContent = !v ? "· No English voice on this device, so follow the captions." : isMaleGB(v) ? "" : "· This device has no British male voice, so it uses the nearest one it has.";
  }
  muteInfo() { const b = this.el.querySelector('[data-fact="mute"]'); if (b) { b.textContent = muted() ? "🔇" : "🔊"; b.setAttribute("aria-pressed", String(muted())); b.setAttribute("aria-label", muted() ? "Sound off" : "Sound on"); } }
  // Show a scene: still (paused) or as the start of playing it.
  show(i, still = false) {
    this.i = clamp(i, 0, this.frames.length - 1);
    const fr = this.frames[this.i]; if (!fr) return;
    this.from = this.drawn ? { ...this.drawn.pos } : { ...fr.pos };
    this.ballFrom = this.drawn ? this.drawn.ball : fr.ball;
    this.camFrom = this.drawn ? this.drawn.cam : fr.cam;
    this.start = performance.now() - (still ? 10000 : 0);
    this.word = -1; this.wordAt = performance.now(); this.bounds = false; this.reached = []; this.spoken = false;
    const s = fr.s;
    const set = (sel, v) => { const x = this.el.querySelector(sel); if (x) x.textContent = v; };
    set(".film-tag", s.tag ? `— ${s.tag}` : ""); set(".film-head", s.head); set(".film-sub", s.sub);
    // a long headline gets smaller until it fits across
    const head = this.el.querySelector(".film-head");
    if (head && head.parentElement) {
      head.style.fontSize = "";
      const room = head.parentElement.clientWidth - 28;
      let size = parseFloat(getComputedStyle(head).fontSize) || 48;
      while (room > 0 && head.scrollWidth > room && size > 18) { size -= 2; head.style.fontSize = `${size}px`; }
    }
    const top = this.el.querySelector(".film-top"); if (top && !still) { top.classList.remove("in"); void top.offsetWidth; top.classList.add("in"); }
    this.el.querySelectorAll(".film-dots button").forEach((b, j) => { b.classList.toggle("on", j === this.i); b.classList.toggle("done", j < this.i); });
    this.caption(still ? -1 : 0);
    if (still) this.drawn = null;
    this.paint(); // start drawing (and keep drawing while it moves)
  }
  // The second, from the start of this scene, at which the voice said word i. With word timings
  // from the voice, a word not said yet is Infinity (so its move waits for it); otherwise an estimate.
  wordTime(i) {
    if (this.bounds) return this.reached[i] ?? (this.spoken ? (performance.now() - this.start) / 1000 : Infinity);
    return estimateWords(this.frames[this.i])(i);
  }
  heard(w) {
    const t = (performance.now() - this.start) / 1000;
    for (let j = 0; j <= w; j++) if (this.reached[j] == null) this.reached[j] = t;
  }
  caption(w) {
    const cap = this.el.querySelector(".film-cap"); if (!cap) return;
    const words = sayWords(this.frames[this.i]?.s.say).words;
    if (w < 0 || !words.length || !this.playing) { cap.innerHTML = ""; return; }
    w = clamp(w, 0, words.length - 1);
    const c = Math.floor(w / 4) * 4;
    cap.innerHTML = words.slice(c, c + 4).map((x, j) => `<span class="${c + j === w ? "on" : ""}">${esc(x)}</span>`).join(" ");
  }
  paint() {
    const fr = this.frames[this.i]; if (!fr || !this.cam) return;
    const now = performance.now(), e = (now - this.start) / 1000;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawn = drawFrame(this.ctx, this.cam, fr, { from: this.from, ballFrom: this.ballFrom, camFrom: this.camFrom, e, now, wt: (i) => this.wordTime(i) });
    // keep drawing while things move, or while playing (for the pulsing rings)
    const busy = e < (Number.isFinite(this.drawn.done) ? this.drawn.done : 6) + 0.5 || this.playing;
    cancelAnimationFrame(this.raf);
    if (busy && this.el.isConnected) this.raf = requestAnimationFrame(() => this.tick());
  }
  tick() {
    if (this.playing && !this.bounds) {
      // no word timings from the voice (or no voice): move the caption along by time
      const fr = this.frames[this.i], n = sayWords(fr.s.say).words.length, per = (this.secs || sceneSecs(fr.s)) / Math.max(1, n + 1.5);
      const w = Math.min(n - 1, Math.floor((performance.now() - this.start) / 1000 / per));
      if (w !== this.word) { this.word = w; this.caption(w); }
    }
    this.paint();
  }
  play(from = this.i) {
    stopOthers(this);
    this.playing = true; this.el.classList.add("playing");
    const btn = this.el.querySelector('[data-fact="toggle"]'); if (btn) { btn.textContent = "❚❚"; btn.setAttribute("aria-label", "Pause"); }
    synth()?.cancel();
    clearTimeout(this.timer); clearTimeout(this.watch);
    this.token = (this.token || 0) + 1;
    this.voice = synth() && chosenVoice() && !muted() ? chosenVoice() : null;
    if (this.voice) speaking = this;
    this.part(from, this.token);
  }
  // Play one part (scene): say its words, or wait as long as they'd take, then go on to the next.
  part(i, token) {
    if (token !== this.token || !this.playing) return;
    if (i >= this.frames.length) { this.finish(); return; }
    const fr = this.frames[i], began = performance.now(), need = Math.max(timeline(fr).done, 2.4);
    this.secs = sceneSecs(fr.s); this.show(i);
    const next = (minSecs) => {
      clearTimeout(this.timer); clearTimeout(this.watch);
      const left = Math.max(0.35, minSecs - (performance.now() - began) / 1000);
      this.timer = setTimeout(() => this.part(i + 1, token), left * 1000);
    };
    const s = synth();
    if (!this.voice || !s) { next(Math.max(this.secs, need)); return; }
    const sw = sayWords(fr.s.say), u = new window.SpeechSynthesisUtterance(sw.speech || " ");
    u.voice = this.voice; u.lang = this.voice.lang; u.rate = 1; u.pitch = 1;
    let started = false;
    u.onstart = () => { started = true; };
    u.onboundary = (ev) => {
      if (token !== this.token || this.i !== i || ev.name === "sentence") return;
      this.bounds = true;
      let w = 0; while (w + 1 < sw.starts.length && sw.starts[w + 1] <= ev.charIndex) w++;
      this.heard(w); this.word = w; this.caption(w);
    };
    u.onend = () => {
      if (token !== this.token) return;
      this.spoken = true;
      // let any move that started on the last words finish before the next part
      const done = Number.isFinite(this.drawn?.done) ? this.drawn.done : need;
      next(Math.max(done, (performance.now() - began) / 1000 + 0.35));
    };
    u.onerror = (ev) => { if (token !== this.token || ev?.error === "interrupted" || ev?.error === "canceled") return; this.voice = null; next(Math.max(this.secs, need)); };
    this.utter = u; // kept, so the browser doesn't drop it before it ends
    s.speak(u);
    // Some browsers never start speaking (or never say they've finished): carry on with captions only.
    this.watch = setTimeout(() => {
      if (token !== this.token || this.i !== i) return;
      if (!started) { s.cancel(); this.voice = null; next(Math.max(this.secs, need)); return; }
      this.watch = setTimeout(() => { if (token === this.token && this.i === i) { s.cancel(); next(0); } }, (this.secs * 2 + 6) * 1000);
    }, 2500);
  }
  pause() {
    this.token = (this.token || 0) + 1;
    clearTimeout(this.timer); clearTimeout(this.watch);
    if (speaking === this) { synth()?.cancel(); speaking = null; }
    this.playing = false; this.el.classList.remove("playing");
    const btn = this.el.querySelector('[data-fact="toggle"]'); if (btn) { btn.textContent = "▶"; btn.setAttribute("aria-label", "Play"); }
    this.caption(-1); this.paint();
  }
  finish() { this.pause(); this.el.classList.add("ended"); }
  stop() { this.pause(); cancelAnimationFrame(this.raf); this.ro?.disconnect(); }
}
function stopOthers(me) { for (const el of document.querySelectorAll(".film.playing")) { const p = players.get(el); if (p && p !== me) p.pause(); } }

export function mountFilms(root = document) {
  for (const el of root.querySelectorAll?.(".film:not([data-mounted])") || []) {
    el.dataset.mounted = "1";
    try { players.set(el, new Player(el)); } catch (e) { if (e instanceof NoCanvas) continue; console.error(e); el.querySelector(".film-info")?.insertAdjacentHTML("beforeend", `<p class="err-text fine">This video couldn't be drawn.</p>`); }
  }
}
class NoCanvas extends Error {} // a browser (or test page) that can't draw
let wired = false;
export function enableFilms(doc = document) {
  if (wired || typeof document === "undefined") return; wired = true;
  doc.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-fact]"), el = b?.closest(".film"); if (!el) return;
    const p = players.get(el); if (!p) return;
    e.preventDefault();
    const a = b.dataset.fact;
    el.classList.remove("ended");
    if (a === "play") p.play(p.i >= p.frames.length - 1 && !p.playing ? 0 : p.i);
    else if (a === "toggle") { if (p.playing) p.pause(); else p.play(p.el.classList.contains("ended") ? 0 : p.i); }
    else if (a === "restart") { p.drawn = null; if (p.playing) p.play(0); else p.show(0, true); }
    else if (a === "go") { const i = +b.dataset.i; if (p.playing) p.play(i); else { p.show(i, false); p.caption(-1); } }
    else if (a === "mute") { store.set(MUTE_KEY, muted() ? "" : "1"); document.querySelectorAll(".film[data-mounted]").forEach((x) => players.get(x)?.muteInfo()); if (p.playing) p.play(p.i); }
  });
  // Start players as they appear on the page, and quieten any that leave it.
  if (typeof MutationObserver !== "function" || !doc.body) return;
  const mo = new MutationObserver(() => {
    mountFilms(doc);
    if (speaking && !speaking.el.isConnected) { speaking.stop(); speaking = null; }
  });
  mo.observe(doc.body, { childList: true, subtree: true });
  mountFilms(doc);
  globalThis.addEventListener?.("hashchange", () => { if (speaking && !speaking.el.isConnected) { speaking.stop(); speaking = null; } });
}
export const playerOf = (el) => players.get(el);
