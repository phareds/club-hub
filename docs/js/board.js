// Drill board: draw a drill on a pitch, step by step, and play it back.
// A board is saved as short JSON text with the drill. Coordinates are in the drawing's own units:
// x 0 to 100 left to right, y 0 to 64 top to bottom. Players carry only a number, never a name.
import { esc } from "./util.js";

export const BOARD_MAX = { items: 30, steps: 8, arrows: 16, text: 20000, caption: 140 };
const W = 100, H = 64;
export const PITCHES = { grid: "Grid (training area)", half: "Half pitch", full: "Full pitch" };
export const ITEM_TYPES = {
  a: { label: "Red player", short: "Red", player: true },
  b: { label: "Blue player", short: "Blue", player: true },
  n: { label: "Yellow player (plays for both teams)", short: "Yellow", player: true },
  ball: { label: "Ball", short: "Ball" },
  cone: { label: "Cone", short: "Cone" },
  pole: { label: "Pole", short: "Pole" },
  goal: { label: "Goal", short: "Goal" },
};
export const ARROW_TYPES = { pass: "Pass", run: "Run", dribble: "Dribble" };

const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
const okXY = (p) => Array.isArray(p) && p.length === 2 && !Number.isNaN(num(p[0])) && !Number.isNaN(num(p[1]));
const xy = (p) => [r1(clamp(p[0], 0, W)), r1(clamp(p[1], 0, H))];

export function emptyBoard(pitch = "grid") {
  return { v: 1, p: PITCHES[pitch] ? pitch : "grid", num: false, items: [], steps: [{ at: {}, ar: [] }] };
}

// Check and tidy a board from anywhere (a saved drill, the AI, a draft). Returns null if there's nothing on it.
export function cleanBoard(raw) {
  let b = raw;
  if (typeof b === "string") { if (!b || b.length > BOARD_MAX.text) return null; try { b = JSON.parse(b); } catch { return null; } }
  if (!b || typeof b !== "object") return null;
  const out = emptyBoard(b.p);
  out.num = b.num === true;
  const seen = new Set();
  for (const it of Array.isArray(b.items) ? b.items : []) {
    if (out.items.length >= BOARD_MAX.items) break;
    if (!it || !ITEM_TYPES[it.t] || typeof it.i !== "string" || !/^[a-z]{1,4}[0-9]{1,3}$/.test(it.i) || seen.has(it.i)) continue;
    seen.add(it.i);
    out.items.push(it.t === "goal" && it.r === 90 ? { i: it.i, t: it.t, r: 90 } : { i: it.i, t: it.t });
  }
  const steps = (Array.isArray(b.steps) ? b.steps : []).slice(0, BOARD_MAX.steps).map((s) => {
    const at = {};
    for (const [k, p] of Object.entries(s && typeof s.at === "object" && s.at ? s.at : {})) if (seen.has(k) && okXY(p)) at[k] = xy(p);
    const ar = (Array.isArray(s?.ar) ? s.ar : []).filter((a) => a && ARROW_TYPES[a.k] && okXY(a.a) && okXY(a.b))
      .slice(0, BOARD_MAX.arrows).map((a) => ({ k: a.k, a: xy(a.a), b: xy(a.b) }));
    const c = typeof s?.c === "string" ? s.c.replace(/\s+/g, " ").trim().slice(0, BOARD_MAX.caption) : "";
    return c ? { at, ar, c } : { at, ar };
  });
  out.steps = steps.length ? steps : [{ at: {}, ar: [] }];
  return out.items.length || out.steps.some((s) => s.ar.length) ? out : null;
}
export const boardText = (b) => { const c = cleanBoard(b); return c ? JSON.stringify(c) : ""; };

// Where an item is at a step: its latest position at or before that step, or null if it hasn't come on yet.
export function posAt(b, id, s) {
  for (let i = Math.min(s, b.steps.length - 1); i >= 0; i--) if (b.steps[i].at[id]) return b.steps[i].at[id];
  return null;
}
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
function playerNumbers(b) {
  const n = {}, count = {};
  for (const it of b.items) if (ITEM_TYPES[it.t].player) n[it.i] = (count[it.t] = (count[it.t] || 0) + 1);
  return n;
}

// ---------- drawing ----------
function pitchLines(p) {
  const L = (d) => `<path d="${d}" class="bd-line"/>`;
  if (p === "full") return `<rect x="3" y="3" width="94" height="58" class="bd-line"/>${L("M50 3V61")}<circle cx="50" cy="32" r="7" class="bd-line"/><circle cx="50" cy="32" r=".6" class="bd-spot"/>
    <rect x="3" y="18" width="13" height="28" class="bd-line"/><rect x="84" y="18" width="13" height="28" class="bd-line"/>
    <rect x="3" y="26" width="5" height="12" class="bd-line"/><rect x="92" y="26" width="5" height="12" class="bd-line"/>
    <rect x="1" y="29" width="2" height="6" class="bd-goalnet"/><rect x="97" y="29" width="2" height="6" class="bd-goalnet"/>`;
  if (p === "half") return `<rect x="3" y="3" width="94" height="58" class="bd-line"/>${L("M3 25a7 7 0 0 1 0 14")}
    <rect x="72" y="14" width="25" height="36" class="bd-line"/><rect x="88" y="24" width="9" height="16" class="bd-line"/>
    <circle cx="82" cy="32" r=".6" class="bd-spot"/><rect x="97" y="28" width="2.5" height="8" class="bd-goalnet"/>`;
  return `<rect x="8" y="6" width="84" height="52" class="bd-line bd-grid"/>`;
}
function itemSVG(it, p, { sel = false, number = 0, fade = 1 } = {}) {
  const [x, y] = p, o = fade < 1 ? ` opacity="${r1(fade * 100) / 100}"` : "";
  const ring = sel ? `<circle cx="${x}" cy="${y}" r="4.2" class="bd-sel"/>` : "";
  let g;
  if (ITEM_TYPES[it.t].player) g = `<circle cx="${x}" cy="${y}" r="2.4" class="bd-p bd-${it.t}"/>${number ? `<text x="${x}" y="${r1(y + 1.05)}" class="bd-num bd-num-${it.t}">${number}</text>` : ""}`;
  else if (it.t === "ball") g = `<circle cx="${x}" cy="${y}" r="1.25" class="bd-ball"/>`;
  else if (it.t === "cone") g = `<path d="M${x} ${r1(y - 1.6)}L${r1(x + 1.4)} ${r1(y + 1.1)}H${r1(x - 1.4)}Z" class="bd-cone"/>`;
  else if (it.t === "pole") g = `<path d="M${x} ${r1(y - 3)}V${r1(y + 1)}" class="bd-pole"/><circle cx="${x}" cy="${r1(y + 1)}" r=".7" class="bd-polebase"/>`;
  else g = it.r === 90 ? `<rect x="${r1(x - 4)}" y="${r1(y - 0.9)}" width="8" height="1.8" class="bd-goal"/>` : `<rect x="${r1(x - 0.9)}" y="${r1(y - 4)}" width="1.8" height="8" class="bd-goal"/>`;
  return `<g data-item="${esc(it.i)}"${o}>${ring}${g}</g>`;
}
function arrowSVG(a, i, { sel = false, fade = 1 } = {}) {
  const [x1, y1] = a.a, [x2, y2] = a.b, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, hx = x2 - ux * 2.2, hy = y2 - uy * 2.2;
  let d;
  if (a.k === "dribble") {
    const n = Math.max(2, Math.round((len - 2.2) / 2.4)), pts = [];
    for (let k = 0; k <= n * 4; k++) {
      const t = k / (n * 4), w = Math.sin(t * n * 2 * Math.PI) * 0.9 * (k === n * 4 ? 0 : 1);
      pts.push(`${r1(x1 + (hx - x1) * t - uy * w)} ${r1(y1 + (hy - y1) * t + ux * w)}`);
    }
    d = `M${pts.join("L")}`;
  } else d = `M${r1(x1)} ${r1(y1)}L${r1(hx)} ${r1(hy)}`;
  const head = `M${r1(x2)} ${r1(y2)}L${r1(hx - uy * 1.3)} ${r1(hy + ux * 1.3)}L${r1(hx + uy * 1.3)} ${r1(hy - ux * 1.3)}Z`;
  const o = fade < 1 ? ` opacity="${r1(fade * 100) / 100}"` : "";
  return `<g data-arrow="${i}" class="bd-ar bd-ar-${a.k}${sel ? " bd-ar-sel" : ""}"${o}><path d="${d}" class="bd-arline"/><path d="${head}" class="bd-arhead"/></g>`;
}
// The board at a step, or between step s and the next when t is between 0 and 1.
export function boardSVG(b, s = 0, { t = 0, sel = null, label = "Drill diagram", preview = null } = {}) {
  s = clamp(s, 0, b.steps.length - 1);
  const next = Math.min(s + 1, b.steps.length - 1), k = ease(t), nums = b.num ? playerNumbers(b) : {};
  const arrows = (b.steps[s].ar || []).map((a, i) => arrowSVG(a, i, { sel: sel?.arrow === i, fade: t ? Math.max(0, 1 - t * 1.6) : 1 })).join("");
  const order = [...b.items].sort((x, y) => (ITEM_TYPES[x.t].player ? 2 : x.t === "ball" ? 3 : 1) - (ITEM_TYPES[y.t].player ? 2 : y.t === "ball" ? 3 : 1));
  const items = order.map((it) => {
    const p0 = posAt(b, it.i, s), p1 = t ? posAt(b, it.i, next) : p0;
    if (!p0 && !p1) return "";
    const p = p0 && p1 ? [r1(p0[0] + (p1[0] - p0[0]) * k), r1(p0[1] + (p1[1] - p0[1]) * k)] : p0 || p1;
    const fade = !p0 ? k : !p1 ? 1 - k : 1;
    return itemSVG(it, p, { sel: sel?.item === it.i, number: nums[it.i] || 0, fade });
  }).join("");
  const pv = preview ? arrowSVG(preview, -1, { fade: 0.7 }) : "";
  return `<svg viewBox="0 0 ${W} ${H}" class="board-svg" role="img" aria-label="${esc(label)}"><rect width="${W}" height="${H}" rx="2" class="bd-grass"/>
    <g class="bd-stripes">${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * 20}" width="10" height="${H}"/>`).join("")}</g>
    ${pitchLines(b.p)}${arrows}${pv}${items}</svg>`;
}

// ---------- read-only viewer, with Play and the steps ----------
export function viewerHTML(raw, { label = "Drill diagram" } = {}) {
  const b = cleanBoard(raw);
  if (!b) return "";
  const n = b.steps.length;
  return `<div class="bview" data-board="${esc(JSON.stringify(b))}" data-step="0">
    <div class="bview-pic">${boardSVG(b, 0, { label })}</div>
    ${capHTML(b, 0)}
    ${n > 1 ? `<div class="bview-bar"><button type="button" class="btn small" data-bact="play">▶ Play</button>
      <span class="bsteps">${b.steps.map((_, i) => `<button type="button" class="bstep ${i ? "" : "on"}" data-bact="vstep" data-s="${i}" aria-label="Step ${i + 1}">${i + 1}</button>`).join("")}</span></div>` : ""}
  </div>`;
}
// What happens in a step, in words, under the picture. Shown only when the board has words for its steps.
const hasCaps = (b) => b.steps.some((x) => x.c);
function capHTML(b, s) {
  if (!hasCaps(b)) return "";
  const c = b.steps[s]?.c || "";
  return `<p class="bview-cap" aria-live="polite">${b.steps.length > 1 ? `<strong>Step ${s + 1}.</strong> ` : ""}${esc(c)}</p>`;
}
function showCap(v, b, s) { const p = v.querySelector(".bview-cap"); if (p) p.outerHTML = capHTML(b, s); }
function viewerShow(v, s) {
  const b = JSON.parse(v.dataset.board);
  v.dataset.step = String(s);
  v.querySelector(".bview-pic").innerHTML = boardSVG(b, s);
  showCap(v, b, s);
  v.querySelectorAll(".bstep").forEach((x) => x.classList.toggle("on", +x.dataset.s === s));
}

// Play every step in turn: show a step and its arrows, then move everyone to the next step.
const playing = new WeakMap();
function play(root, get, draw, done) {
  const b = get(); if (!b || b.steps.length < 2) return;
  if (playing.get(root)) { playing.get(root).stop = true; return; }
  const job = { stop: false }; playing.set(root, job);
  const hold = 700, move = 1100, raf = globalThis.requestAnimationFrame || ((f) => setTimeout(() => f(Date.now()), 16));
  let s = 0, start = null;
  const tick = (now) => {
    if (job.stop || !root.isConnected) { playing.delete(root); done(s); return; }
    start ??= now;
    const el = now - start;
    if (s >= b.steps.length - 1) { draw(s, 0); playing.delete(root); done(s); return; }
    if (el < hold) draw(s, 0);
    else if (el < hold + move) draw(s, (el - hold) / move);
    else { s++; start = now; draw(s, 0); }
    raf(tick);
  };
  raf(tick);
}

// ---------- editor ----------
// The editor draws inside a box in the drill form and keeps its board in a hidden box named "board".
let ED = null;
function edState(box) {
  if (ED && ED.box === box && box.isConnected) return ED;
  const field = box.querySelector('input[name="board"]');
  const b = cleanBoard(field?.value || "") || emptyBoard();
  ED = { box, b, s: 0, tool: "move", sel: null, hist: [], drag: null, preview: null };
  return ED;
}
export function editorHTML(raw) {
  const b = cleanBoard(raw) || emptyBoard();
  const st = { b, s: 0, tool: "move", sel: null, hist: [] };
  return `<div class="board-ed" data-board-ed><input type="hidden" name="board" value="${esc(cleanBoard(raw) ? JSON.stringify(b) : "")}"><div class="bed-in">${editorInner(st)}</div></div>`;
}
function toolBtn(st, key, label, extra = "") {
  return `<button type="button" class="btool ${st.tool === key ? "on" : ""} ${extra}" data-bact="tool" data-tool="${key}" aria-pressed="${st.tool === key}">${label}</button>`;
}
function editorInner(st) {
  const b = st.b, n = b.steps.length, selItem = st.sel?.item ? b.items.find((i) => i.i === st.sel.item) : null;
  const hint = st.tool === "move" ? "Drag anything to move it. Tap a player, a cone or an arrow to pick it."
    : ARROW_TYPES[st.tool] ? `Press where the ${ARROW_TYPES[st.tool].toLowerCase()} starts and drag to where it ends.`
    : `Tap the pitch to add a ${ITEM_TYPES[st.tool].short.toLowerCase()}${ITEM_TYPES[st.tool].player ? " player" : ""}.`;
  return `<div class="bed-tools" role="toolbar" aria-label="Drawing tools">
      ${toolBtn(st, "move", "✋ Move")}
      <span class="bsep"></span>
      ${toolBtn(st, "a", "<i class=\"dot bd-a\"></i>Red")}${toolBtn(st, "b", "<i class=\"dot bd-b\"></i>Blue")}${toolBtn(st, "n", "<i class=\"dot bd-n\"></i>Yellow")}
      ${toolBtn(st, "ball", "⚽ Ball")}${toolBtn(st, "cone", "<i class=\"tri\"></i>Cone")}${toolBtn(st, "pole", "│ Pole")}${toolBtn(st, "goal", "▭ Goal")}
      <span class="bsep"></span>
      ${toolBtn(st, "pass", "⇢ Pass")}${toolBtn(st, "run", "→ Run")}${toolBtn(st, "dribble", "〜 Dribble")}
    </div>
    <p class="fine bed-hint">${esc(hint)}</p>
    <div class="bed-pic" data-bed-pic>${boardSVG(b, st.s, { sel: st.sel, preview: st.preview, label: "Drill diagram you're drawing" })}</div>
    <div class="bed-steps"><span class="fine">Steps</span>
      ${b.steps.map((_, i) => `<button type="button" class="bstep ${i === st.s ? "on" : ""}" data-bact="step" data-s="${i}" aria-label="Step ${i + 1}">${i + 1}</button>`).join("")}
      ${n < BOARD_MAX.steps ? `<button type="button" class="btn small ghost" data-bact="addStep" title="Copies this step and moves players and balls along this step's arrows">+ Next step</button>` : ""}
      ${n > 1 ? `<button type="button" class="btn small" data-bact="play">▶ Play</button>` : ""}
    </div>
    <label class="bed-cap">What happens in step ${st.s + 1} (optional)<input type="text" data-binput="cap" maxlength="${BOARD_MAX.caption}" value="${esc(b.steps[st.s].c || "")}" placeholder="e.g. Red passes to the player in the gate"></label>
    <div class="bed-opts row wrap">
      <label class="inline">Pitch <select data-bchange="pitch">${Object.entries(PITCHES).map(([k, l]) => `<option value="${k}" ${b.p === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="inline check"><input type="checkbox" data-bchange="num" ${b.num ? "checked" : ""}> Number the players</label>
      <span class="grow"></span>
      ${selItem?.t === "goal" ? `<button type="button" class="btn small ghost" data-bact="rotate">↻ Turn goal</button>` : ""}
      ${st.sel ? `<button type="button" class="btn small ghost danger-text" data-bact="del">Remove ${st.sel.arrow != null ? "arrow" : "it"}</button>` : ""}
      ${n > 1 ? `<button type="button" class="btn small ghost" data-bact="delStep">Remove step ${st.s + 1}</button>` : ""}
      <button type="button" class="btn small ghost" data-bact="undo" ${st.hist.length ? "" : "disabled"}>Undo</button>
      ${b.items.length || b.steps.some((x) => x.ar.length) ? `<button type="button" class="btn small ghost danger-text" data-bact="clear">Clear all</button>` : ""}
    </div>`;
}
function save(st) {
  const f = st.box.querySelector('input[name="board"]');
  if (f) f.value = boardText(st.b);
}
function redraw(st, all = true) {
  if (all) st.box.querySelector(".bed-in").innerHTML = editorInner(st);
  else st.box.querySelector("[data-bed-pic]").innerHTML = boardSVG(st.b, st.s, { sel: st.sel, preview: st.preview, label: "Drill diagram you're drawing" });
}
function remember(st) { st.hist.push(JSON.stringify(st.b)); if (st.hist.length > 40) st.hist.shift(); }
let seq = 0;
function newId(b, t) {
  const base = t.slice(0, 4), used = new Set(b.items.map((x) => x.i));
  for (let k = 1; k < 1000; k++) { const id = `${base}${k}`; if (!used.has(id)) return id; }
  return `${base}${++seq % 999}`;
}
function hitItem(st, p) {
  const b = st.b;
  let best = null, bd = 3.6;
  for (const it of b.items) {
    const q = posAt(b, it.i, st.s); if (!q) continue;
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) - (it.t === "goal" ? 1.5 : 0);
    if (d < bd || (d === bd && ITEM_TYPES[it.t].player)) { bd = d; best = it.i; }
  }
  return best;
}
function hitArrow(st, p) {
  const ar = st.b.steps[st.s].ar;
  let best = null, bd = 2;
  ar.forEach((a, i) => {
    const [x1, y1] = a.a, [x2, y2] = a.b, dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1;
    const t = clamp(((p[0] - x1) * dx + (p[1] - y1) * dy) / L, 0, 1), d = Math.hypot(x1 + dx * t - p[0], y1 + dy * t - p[1]);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

// Everything the editor does. Pointer and button handlers call this; so do the tests.
export function editorDo(box, act, arg = {}) {
  const st = edState(box), b = st.b;
  switch (act) {
    case "tool": st.tool = ITEM_TYPES[arg.tool] || ARROW_TYPES[arg.tool] || arg.tool === "move" ? arg.tool : "move"; if (st.tool !== "move") st.sel = null; break;
    case "step": st.s = clamp(+arg.s || 0, 0, b.steps.length - 1); st.sel = null; break;
    case "pitch": if (PITCHES[arg.value]) { remember(st); b.p = arg.value; } break;
    case "num": remember(st); b.num = !!arg.on; break;
    case "cap": { // typing: keep the box as it is, so the cursor stays put
      const c = String(arg.value || "").replace(/\s+/g, " ").trimStart().slice(0, BOARD_MAX.caption);
      if (c) b.steps[st.s].c = c; else delete b.steps[st.s].c;
      save(st); return {};
    }
    case "load": { // a whole new board, e.g. one the AI drew and the coach chose to use
      const nb = cleanBoard(arg.board); if (!nb) return { error: "That drawing couldn't be used." };
      remember(st); st.b = nb; st.s = 0; st.sel = null; st.tool = "move"; break;
    }
    case "down": {
      const p = xy(arg.p);
      if (st.tool === "move") {
        const id = hitItem(st, p);
        if (id) { st.sel = { item: id }; remember(st); st.drag = { id, moved: false }; }
        else { const a = hitArrow(st, p); st.sel = a != null ? { arrow: a } : null; }
      } else if (ARROW_TYPES[st.tool]) {
        if (b.steps[st.s].ar.length >= BOARD_MAX.arrows) return { error: `Up to ${BOARD_MAX.arrows} arrows in a step.` };
        const id = hitItem(st, p), from = id ? posAt(b, id, st.s) : p;
        st.drag = { arrow: true, from: [...from] }; st.preview = { k: st.tool, a: [...from], b: p };
      } else {
        if (b.items.length >= BOARD_MAX.items) return { error: `Up to ${BOARD_MAX.items} players and pieces on one board.` };
        remember(st);
        const id = newId(b, st.tool);
        b.items.push({ i: id, t: st.tool });
        b.steps[st.s].at[id] = p;
        st.sel = { item: id }; st.drag = { id, moved: true };
      }
      break;
    }
    case "move": {
      if (!st.drag) return {};
      const p = xy(arg.p);
      if (st.drag.arrow) { st.preview = { k: st.tool, a: st.drag.from, b: p }; redraw(st, false); return {}; }
      b.steps[st.s].at[st.drag.id] = p; st.drag.moved = true; redraw(st, false); return {};
    }
    case "up": {
      const d = st.drag; st.drag = null;
      if (d?.arrow) {
        const p = xy(arg.p || st.preview?.b || d.from); st.preview = null;
        if (Math.hypot(p[0] - d.from[0], p[1] - d.from[1]) >= 3) { remember(st); b.steps[st.s].ar.push({ k: st.tool, a: xy(d.from), b: p }); st.sel = null; }
      } else if (d && !d.moved) st.hist.pop();
      break;
    }
    case "del": {
      if (!st.sel) break;
      remember(st);
      if (st.sel.arrow != null) b.steps[st.s].ar.splice(st.sel.arrow, 1);
      else { b.items = b.items.filter((x) => x.i !== st.sel.item); b.steps.forEach((x) => delete x.at[st.sel.item]); }
      st.sel = null; break;
    }
    case "rotate": { const it = b.items.find((x) => x.i === st.sel?.item); if (it?.t === "goal") { remember(st); if (it.r === 90) delete it.r; else it.r = 90; } break; }
    case "addStep": {
      if (b.steps.length >= BOARD_MAX.steps) return { error: `Up to ${BOARD_MAX.steps} steps.` };
      remember(st);
      // Everyone stays where they are, except whoever an arrow starts from: they go to its end.
      const at = {};
      for (const it of b.items) { const q = posAt(b, it.i, st.s); if (q) at[it.i] = [...q]; }
      const moved = new Set();
      for (const a of b.steps[st.s].ar) {
        let best = null, bd = 3.2;
        for (const it of b.items) {
          if (moved.has(it.i) || !at[it.i] || !(ITEM_TYPES[it.t].player || it.t === "ball")) continue;
          const d = Math.hypot(at[it.i][0] - a.a[0], at[it.i][1] - a.a[1]);
          // a pass moves the ball; a run moves the player; a dribble moves both
          const want = a.k === "pass" ? it.t === "ball" : a.k === "run" ? ITEM_TYPES[it.t].player : true;
          if (want && d < bd) { bd = d; best = it.i; }
        }
        if (best) { const ballGoes = b.items.find((it) => it.i === best)?.t === "ball"; at[best] = ballGoes ? xy([a.b[0] + 1.6, a.b[1] + 1]) : [...a.b]; moved.add(best); }
        if (a.k === "dribble") {
          const ball = b.items.find((it) => it.t === "ball" && !moved.has(it.i) && at[it.i] && Math.hypot(at[it.i][0] - a.a[0], at[it.i][1] - a.a[1]) < 5);
          if (ball) { at[ball.i] = [r1(a.b[0] + 1.6), r1(a.b[1] + 1)]; moved.add(ball.i); }
        }
      }
      b.steps.splice(st.s + 1, 0, { at, ar: [] });
      st.s += 1; st.sel = null; st.tool = st.tool === "move" || ARROW_TYPES[st.tool] ? st.tool : "move";
      break;
    }
    case "delStep": {
      if (b.steps.length < 2) break;
      remember(st);
      const gone = b.steps.splice(st.s, 1)[0];
      // Anyone who first came on in the removed step keeps their place in the step after it.
      if (b.steps[st.s]) for (const [k, p] of Object.entries(gone.at)) if (!b.steps[st.s].at[k] && !posAt(b, k, st.s)) b.steps[st.s].at[k] = p;
      st.s = Math.max(0, st.s - 1); st.sel = null; break;
    }
    case "undo": { const h = st.hist.pop(); if (h) { st.b = JSON.parse(h); st.s = Math.min(st.s, st.b.steps.length - 1); st.sel = null; } break; }
    case "clear": remember(st); st.b = emptyBoard(b.p); st.s = 0; st.sel = null; break;
    default: return {};
  }
  save(st); redraw(st);
  return {};
}

// ---------- wiring: one set of listeners for every board on the page ----------
function svgPoint(svg, e) {
  const r = svg.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
}
let wired = false;
export function enableBoards(doc = document) {
  if (wired) return; wired = true;
  doc.addEventListener("click", (e) => {
    const btn = e.target.closest?.("[data-bact]"); if (!btn) return;
    const view = btn.closest(".bview"), box = btn.closest("[data-board-ed]");
    const a = btn.dataset.bact;
    if (view) {
      if (a === "vstep") viewerShow(view, +btn.dataset.s);
      if (a === "play") {
        btn.textContent = "■ Stop";
        play(view, () => JSON.parse(view.dataset.board), (s, t) => {
          const vb = JSON.parse(view.dataset.board);
          view.querySelector(".bview-pic").innerHTML = boardSVG(vb, s, { t });
          if (+view.dataset.capAt !== s) { view.dataset.capAt = String(s); showCap(view, vb, s); }
          view.querySelectorAll(".bstep").forEach((x) => x.classList.toggle("on", +x.dataset.s === s));
        }, (s) => { viewerShow(view, s); btn.textContent = "▶ Play"; });
      }
      return;
    }
    if (!box) return;
    if (a === "play") {
      const st = edState(box);
      btn.textContent = "■ Stop";
      play(box, () => st.b, (s, t) => { box.querySelector("[data-bed-pic]").innerHTML = boardSVG(st.b, s, { t }); }, () => redraw(st));
      return;
    }
    const r = editorDo(box, a, { ...btn.dataset });
    if (r?.error) hintError(box, r.error);
  });
  doc.addEventListener("change", (e) => {
    const el = e.target.closest?.("[data-bchange]"), box = el?.closest("[data-board-ed]"); if (!box) return;
    editorDo(box, el.dataset.bchange, { value: el.value, on: el.checked });
  });
  doc.addEventListener("input", (e) => {
    const el = e.target.closest?.("[data-binput]"), box = el?.closest("[data-board-ed]"); if (!box) return;
    editorDo(box, el.dataset.binput, { value: el.value });
  });
  doc.addEventListener("pointerdown", (e) => {
    const svg = e.target.closest?.("[data-bed-pic] svg"), box = svg?.closest("[data-board-ed]"); if (!box) return;
    e.preventDefault();
    const st = edState(box);
    const r = editorDo(box, "down", { p: svgPoint(svg, e) });
    if (r?.error) { hintError(box, r.error); return; }
    if (!st.drag) return;
    const pic = box.querySelector("[data-bed-pic]");
    const mv = (ev) => { const s2 = pic.querySelector("svg"); if (s2) editorDo(box, "move", { p: svgPoint(s2, ev) }); };
    const up = (ev) => {
      doc.removeEventListener("pointermove", mv); doc.removeEventListener("pointerup", up); doc.removeEventListener("pointercancel", up);
      const s2 = pic.querySelector("svg"); editorDo(box, "up", { p: s2 && ev.type === "pointerup" ? svgPoint(s2, ev) : null });
    };
    doc.addEventListener("pointermove", mv); doc.addEventListener("pointerup", up); doc.addEventListener("pointercancel", up);
  });
}
function hintError(box, msg) {
  const h = box.querySelector(".bed-hint"); if (h) { h.textContent = msg; h.classList.add("err-text"); }
}

// ---------- a board the AI draws ----------
// The AI answers in this shape (every field filled in, as the AI companies' JSON modes need).
// fromAI turns it into a board, keeping only what fits: unknown pieces and positions are left out.
const num01 = (d) => ({ type: "number", description: d });
export const AI_BOARD_SCHEMA = {
  type: "object", additionalProperties: false, required: ["pitch", "numbered", "items", "steps"],
  description: "The drill drawn on a pitch, step by step.",
  properties: {
    pitch: { type: "string", enum: Object.keys(PITCHES), description: "grid for a training area, half for a half pitch with one goal on the right, full for a whole pitch." },
    numbered: { type: "boolean", description: "true to show numbers on the players." },
    items: {
      type: "array", description: `Every player and piece of equipment, up to ${BOARD_MAX.items}.`,
      items: { type: "object", additionalProperties: false, required: ["id", "type", "sideways"], properties: {
        id: { type: "string", description: "A short id you choose, used in the steps, e.g. r1, b2, ball1, c4." },
        type: { type: "string", enum: Object.keys(ITEM_TYPES), description: "a red player, b blue player, n yellow player who plays for both teams, ball, cone, pole or goal." },
        sideways: { type: "boolean", description: "For a goal: true if it faces up or down the page instead of left or right. false otherwise." },
      } },
    },
    steps: {
      type: "array", description: `The drill in order, up to ${BOARD_MAX.steps} steps.`,
      items: { type: "object", additionalProperties: false, required: ["caption", "positions", "arrows"], properties: {
        caption: { type: "string", description: `What happens in this step, in one short sentence a child understands, up to ${BOARD_MAX.caption} characters.` },
        positions: {
          type: "array", description: "Where pieces are at the start of this step. Step 1 lists every item. Later steps list only what moved.",
          items: { type: "object", additionalProperties: false, required: ["id", "x", "y"], properties: {
            id: { type: "string", description: "An item's id." }, x: num01("0 (left) to 100 (right)."), y: num01("0 (top) to 64 (bottom)."),
          } },
        },
        arrows: {
          type: "array", description: `What happens during this step, up to ${BOARD_MAX.arrows}. The next step shows where everyone ends up.`,
          items: { type: "object", additionalProperties: false, required: ["kind", "fromX", "fromY", "toX", "toY"], properties: {
            kind: { type: "string", enum: Object.keys(ARROW_TYPES), description: "pass (the ball moves), run (a player moves without the ball) or dribble (a player moves with the ball)." },
            fromX: num01("Start, 0 to 100."), fromY: num01("Start, 0 to 64."), toX: num01("End, 0 to 100."), toY: num01("End, 0 to 64."),
          } },
        },
      } },
    },
  },
};
// How to draw, for the AI's instructions.
export const AI_BOARD_GUIDE = `The drawing is 100 wide and 64 high: x goes from 0 on the left to 100 on the right, y from 0 at the top to 64 at the bottom.
Pitch "grid" is a training area marked from x 8 to 92 and y 6 to 58. Pitch "half" is a half pitch with its goal on the right at x 97, y 32 and the halfway line on the left. Pitch "full" is a whole pitch with goals at x 2, y 32 and x 98, y 32 and halfway at x 50.
Use red players for the attackers or the team with the ball, blue for the defenders or the other team, and yellow for a player who plays for both teams. Players carry numbers, never names.
Keep pieces at least 3 apart so they don't sit on top of each other. Put goals the drill uses as goal items, and mark gates and areas with cones.
Step 1 places everything. Each step's arrows show what happens next: a pass goes from the passer to where the ball is received, a run or dribble goes from the player to where they finish. In the next step, put the players and the ball where those arrows ended.
Use 3 to 6 steps for most drills, each with a short caption.`;

// The AI's drawing as a board, or null if there's nothing usable in it.
export function fromAI(d) {
  if (!d || typeof d !== "object") return null;
  const items = [], ids = new Map(), count = {};
  for (const it of Array.isArray(d.items) ? d.items : []) {
    if (items.length >= BOARD_MAX.items) break;
    const t = it?.type, key = String(it?.id || "");
    if (!ITEM_TYPES[t] || !key || ids.has(key)) continue;
    const base = t.slice(0, 4), id = `${base}${(count[base] = (count[base] || 0) + 1)}`;
    ids.set(key, id);
    items.push(t === "goal" && it.sideways === true ? { i: id, t, r: 90 } : { i: id, t });
  }
  const steps = (Array.isArray(d.steps) ? d.steps : []).slice(0, BOARD_MAX.steps).map((s) => {
    const at = {};
    for (const p of Array.isArray(s?.positions) ? s.positions : []) { const id = ids.get(String(p?.id || "")); if (id && okXY([p.x, p.y])) at[id] = [p.x, p.y]; }
    const ar = (Array.isArray(s?.arrows) ? s.arrows : []).map((a) => ({ k: a?.kind, a: [a?.fromX, a?.fromY], b: [a?.toX, a?.toY] }));
    return { at, ar, c: typeof s?.caption === "string" ? s.caption : "" };
  });
  return cleanBoard({ v: 1, p: d.pitch, num: d.numbered === true, items, steps });
}
// A board in the AI's shape, so the AI can see a drawing when asked to change it.
export function toAI(raw) {
  const b = cleanBoard(raw); if (!b) return null;
  return { pitch: b.p, numbered: b.num, items: b.items.map((it) => ({ id: it.i, type: it.t, sideways: it.r === 90 })),
    steps: b.steps.map((s) => ({ caption: s.c || "", positions: Object.entries(s.at).map(([id, [x, y]]) => ({ id, x, y })), arrows: s.ar.map((a) => ({ kind: a.k, fromX: a.a[0], fromY: a.a[1], toX: a.b[0], toY: a.b[1] })) })) };
}
