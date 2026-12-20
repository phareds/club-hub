// Formations, role areas and the pitch drawing for the Team Foundations.
// Pitch coordinates are percentages: x 0 = left touchline, 100 = right;
// y 0 = our goal line, 100 = the opposition's goal line (we attack upwards).
import { esc } from "./util.js";

export const FORMATS = {
  "5v5": { outfield: 4, formations: ["2-2", "1-2-1", "2-1-1"] },
  "7v7": { outfield: 6, formations: ["2-3-1", "3-2-1", "2-1-2-1", "3-1-2", "2-2-2"] },
  "9v9": { outfield: 8, formations: ["3-3-2", "3-2-3", "2-3-2-1", "3-4-1", "4-3-1"] },
  "11v11": { outfield: 10, formations: ["4-4-2", "4-1-2-1-2", "4-3-3", "4-2-3-1", "3-5-2", "4-1-4-1"] },
};
export const MAX_FORMATIONS = 4;

// Team shapes used to start set play diagrams: centre line (c), depth (d), width (w),
// where the ball is, and where the keeper stands.
const SHAPE = [
  { c: 33, d: 44, w: 1.0, ball: [50, 5], gk: 4, lean: 0 },
  { c: 33, d: 40, w: 0.85, ball: [28, 22], gk: 9, lean: 0.2 },
  { c: 50, d: 38, w: 0.8, ball: [62, 50], gk: 17, lean: 0.2 },
  { c: 66, d: 36, w: 0.85, ball: [72, 82], gk: 25, lean: 0.2 },
  { c: 46, d: 34, w: 0.85, ball: [50, 96], gk: 13, lean: 0 },
];

export const SET_PLAY_TYPES = [
  { key: "cornerFor", label: "Our corner", half: "top", ball: [98, 99], target: [55, 90], phase: 3 },
  { key: "cornerAgainst", label: "Their corner", half: "bottom", ball: [98, 1], target: null, phase: 1 },
  { key: "freeKickFor", label: "Our free kick", half: "top", ball: [62, 72], target: [50, 94], phase: 3 },
  { key: "freeKickAgainst", label: "Their free kick", half: "bottom", ball: [40, 28], target: null, phase: 1 },
  { key: "goalKickFor", label: "Our goal kick", half: "full", ball: [40, 5], target: [12, 30], phase: 0, raw: true },
  { key: "goalKickAgainst", label: "Their goal kick", half: "full", ball: [60, 95], target: null, phase: 4, raw: true },
  { key: "kickOff", label: "Kick-off", half: "full", ball: [50, 50], target: [30, 40], phase: 2 },
  { key: "other", label: "Other", half: "full", ball: [50, 50], target: null, phase: 2 },
];
// Set pieces the coach can draw, in two groups, with up to 4 variations each.
export const SET_PIECE_GROUPS = [
  { key: "attack", label: "Attacking set pieces", types: [["cornerFor", "Corners"], ["freeKickFor", "Free kicks"], ["goalKickFor", "Goal kicks"]] },
  { key: "defend", label: "Defending set pieces", types: [["cornerAgainst", "Corners"], ["freeKickAgainst", "Free kicks"], ["goalKickAgainst", "Goal kicks"]] },
];
export const MAX_VARIATIONS = 4;
export const GROUPED_TYPES = SET_PIECE_GROUPS.flatMap((g) => g.types.map(([k]) => k));
// Swap a point to the other side of the pitch (left <-> right).
export const mirrorXY = (xy) => [Math.round((100 - xy[0]) * 10) / 10, xy[1]];
export const sideOf = (xy) => (xy[0] < 45 ? "left" : xy[0] > 55 ? "right" : "middle");
export const setPlayType = (k) => SET_PLAY_TYPES.find((t) => t.key === k) || SET_PLAY_TYPES[SET_PLAY_TYPES.length - 1];

export function parseFormation(str, format) {
  const lines = String(str || "").split("-").map((n) => parseInt(n, 10));
  if (!lines.length || lines.some((n) => !(n >= 1 && n <= 6)) || lines.length > 5) return null;
  const need = FORMATS[format]?.outfield;
  if (need && lines.reduce((a, b) => a + b, 0) !== need) return null;
  return lines;
}

const SIDES = { 1: ["Centre"], 2: ["Left", "Right"], 3: ["Left", "Centre", "Right"], 4: ["Left", "Left centre", "Right centre", "Right"], 5: ["Left", "Left centre", "Centre", "Right centre", "Right"], 6: ["Left", "Left inside", "Left centre", "Right centre", "Right inside", "Right"] };
function roleName(line, n, j, k) {
  const side = SIDES[k][j];
  if (line === 0) return k === 1 ? "Centre back" : `${side} back`;
  if (line === n - 1) {
    if (k === 1) return "Striker";
    if (k === 3) return ["Left wing", "Striker", "Right wing"][j];
    return `${side} forward`;
  }
  if (n > 3 && k <= 2) {
    // In a five-line shape (like the 4-4-2 diamond) the pair between the holding and attacking mids are centre mids.
    const kind = line === 1 ? "defensive" : line === n - 2 ? "attacking" : "centre";
    if (kind === "centre") return k === 1 ? "Centre mid" : `${side} centre mid`;
    return k === 1 ? `${kind[0].toUpperCase()}${kind.slice(1)} mid` : `${side} ${kind} mid`;
  }
  return k === 1 ? "Centre mid" : `${side} mid`;
}
const abbrOf = (name) => name === "Striker" ? "ST" : name.split(" ").map((w) => w[0].toUpperCase()).join("");

// Every position in a formation, goalkeeper first.
export function positionsFor(lines) {
  const out = [{ key: "gk", name: "Goalkeeper", abbr: "GK", line: -1, j: 0, k: 1, n: lines.length }];
  lines.forEach((k, line) => {
    for (let j = 0; j < k; j++) {
      const name = roleName(line, lines.length, j, k);
      out.push({ key: `l${line}p${j}`, name, abbr: abbrOf(name), line, j, k, n: lines.length });
    }
  });
  return out;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = (v) => Math.round(v * 10) / 10;

function posIn(p, s) {
  if (p.line < 0) return [r1(50 + (s.ball[0] - 50) * 0.12), r1(s.gk)];
  const y = p.n === 1 ? s.c : s.c - s.d / 2 + (s.d * p.line) / (p.n - 1);
  const spread = s.w * 76;
  let x = 50 + (p.k === 1 ? 0 : (p.j / (p.k - 1) - 0.5) * spread);
  x += (s.ball[0] - 50) * s.lean;
  return [r1(clamp(x, 5, 95)), r1(clamp(y, 3, 97))];
}
export function autoPos(p, phase) {
  const s = SHAPE[phase] || SHAPE[2];
  if (p.line < 0 && phase === 0) return [50, s.gk];
  return posIn(p, s);
}

// ---- the ball grid: the coach sets positions and areas for each square the ball can be in ----
// 3 x 3 = 9 squares for 5v5 and 7v7, 4 x 4 = 16 squares for 9v9 and 11v11.
// A square's key is "row-column": row 0 is nearest our goal, column 0 is the left touchline.
export const gridSize = (format) => (format === "9v9" || format === "11v11" ? 4 : 3);
export const cellKey = (r, c) => `${r}-${c}`;
export function cellRC(key, n) {
  const m = /^(\d)-(\d)$/.exec(String(key));
  if (!m || +m[1] >= n || +m[2] >= n) return null;
  return [+m[1], +m[2]];
}
export const cellCentre = (n, r, c) => [r1(((c + 0.5) * 100) / n), r1(((r + 0.5) * 100) / n)];
// Where the ball sits for a square. In the squares in front of either goal it sits on the front line of the
// six-yard box, like a goal kick: our goal kick at the bottom, the other team's at the top.
const GOAL_KICK_Y = [6.2, 93.8];
export function ballSpot(n, r, c) {
  const [x, y] = cellCentre(n, r, c);
  const left = (c * 100) / n, right = ((c + 1) * 100) / n;
  const facesGoal = left < 55.4 && right > 44.6;
  if (!facesGoal || (r !== 0 && r !== n - 1)) return [x, y];
  return [clamp(x, 40, 60), GOAL_KICK_Y[r === 0 ? 0 : 1]];
}
export const cellAt = (n, xy) => cellKey(clamp(Math.floor((xy[1] / 100) * n), 0, n - 1), clamp(Math.floor((xy[0] / 100) * n), 0, n - 1));
export const startCell = (n) => cellKey(0, Math.floor((n - 1) / 2));
const ROWS = { 3: ["in our third", "in the middle third", "in their third"], 4: ["near our goal", "in our half", "in their half", "near their goal"] };
const COLS = { 3: ["left side", "middle", "right side"], 4: ["left wing", "left of centre", "right of centre", "right wing"] };
export const rowLabel = (n, r) => `Ball ${ROWS[n][r]}`;
export function cellLabel(n, key) {
  const rc = cellRC(key, n) || [0, 0];
  return `${rowLabel(n, rc[0])}, ${COLS[n][rc[1]]}`;
}

// The team's suggested spot when the ball is at a point on the pitch.
export function autoPosBall(p, ball) {
  const by = ball[1];
  const s = { c: clamp(20 + 0.5 * by, 24, 68), d: clamp(42 - 0.1 * by, 30, 42), w: 0.8, ball, gk: clamp(4 + by * 0.2, 4, 22), lean: 0.32 };
  return posIn(p, s);
}

// The suggested area a role covers: a rectangle [x1, y1, x2, y2] around their spot.
export function autoZone(p, xy) {
  let rx, ry;
  if (p.line < 0) { rx = 16; ry = 8; }
  else { rx = Math.min(18, 36 / p.k) + 3; ry = p.n <= 2 ? 15 : p.n === 3 ? 12 : 9; }
  return [r1(clamp(xy[0] - rx, 0, 100)), r1(clamp(xy[1] - ry, 0, 100)), r1(clamp(xy[0] + rx, 0, 100)), r1(clamp(xy[1] + ry, 0, 100))];
}
export function okRect(z) {
  return Array.isArray(z) && z.length === 4 && z.every((v) => typeof v === "number" && v >= 0 && v <= 100) && z[2] > z[0] && z[3] > z[1];
}

// Positions and areas for one ball square: the coach's own win over the suggested ones.
export function cellPositions(positions, cells, key, n) {
  const rc = cellRC(key, n) || [0, 0];
  const ball = ballSpot(n, rc[0], rc[1]);
  const c = (cells && cells[key]) || {};
  return positions.map((p) => {
    const xy = Array.isArray(c.p?.[p.key]) ? c.p[p.key] : autoPosBall(p, ball);
    const zone = okRect(c.z?.[p.key]) ? c.z[p.key] : autoZone(p, xy);
    return { ...p, xy, zone };
  });
}

const X = (x) => r1(x * 0.68);
const Y = (y) => r1(105 - y * 1.05);

export function toPct(svg, clientX, clientY) {
  const pt = svg.createSVGPoint();
  pt.x = clientX; pt.y = clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return [r1(clamp(p.x / 0.68, 0, 100)), r1(clamp((105 - p.y) / 1.05, 0, 100))];
}

// A rectangle in pitch % as SVG: top-left corner, width, height.
const zoneGeom = (z) => ({ x: X(z[0]), y: Y(z[3]), w: r1(X(z[2]) - X(z[0])), h: r1(Y(z[1]) - Y(z[3])) });
const CORNERS = (z) => [[z[0], z[1]], [z[2], z[1]], [z[2], z[3]], [z[0], z[3]]];

function zoneSVG(p, selected) {
  const g = zoneGeom(p.zone);
  return `<rect class="zone${p.key === selected ? " on" : ""}" data-zone="${esc(p.key)}" data-rect="${p.zone.join(",")}" x="0" y="0" width="${g.w}" height="${g.h}" style="transform:translate(${g.x}px,${g.y}px)"/>`;
}
function handlesSVG(p) {
  return CORNERS(p.zone).map(([x, y], i) =>
    `<g class="zh" data-drag="zc:${esc(p.key)}:${i}" style="transform:translate(${X(x)}px,${Y(y)}px)"><circle r="3.4" class="hit"/><circle r="1.5"/></g>`).join("");
}

// players: [{key, abbr, xy, zone?:[x1,y1,x2,y2]}]; ball/target: [x,y] or null
// grid: squares across (3 or 4) to draw the ball grid; cell: the square the ball is in.
// handles: draw corner handles on the selected player's area (coach editing).
// ---- danger zones: red, amber and green areas of the pitch ----
// The pitch is split into DZ_COLS x DZ_ROWS squares. Row 0 is at our own goal (the bottom of the picture),
// so the zones stay with our end whichever way the drawing is read. Each square is g (green), a (amber) or r (red).
export const DZ_COLS = 6, DZ_ROWS = 9, DZ_CELLS = DZ_COLS * DZ_ROWS;
export const dzBlank = () => "g".repeat(DZ_CELLS);
export const dzClean = (grid) => {
  const s = typeof grid === "string" ? grid : "";
  return s.length === DZ_CELLS && /^[gar]+$/.test(s) ? s : dzBlank();
};
// A usual starting point: red in front of our goal, amber on our flanks and across the rest of our defensive third.
export function dzUsual() {
  const g = dzBlank().split("");
  for (let c = 0; c < DZ_COLS; c++) {
    g[c] = g[DZ_COLS + c] = c === 0 || c === DZ_COLS - 1 ? "a" : "r";
    g[2 * DZ_COLS + c] = "a";
  }
  return g.join("");
}
const dzGeom = (r, c) => {
  const x1 = Math.max(1, X((c * 100) / DZ_COLS)), x2 = Math.min(67, X(((c + 1) * 100) / DZ_COLS));
  const yTop = Math.max(1, Y(((r + 1) * 100) / DZ_ROWS)), yBot = Math.min(104, Y((r * 100) / DZ_ROWS));
  return { x: r1(x1), y: r1(yTop), w: r1(x2 - x1), h: r1(yBot - yTop) };
};
// paint: the squares can be painted (the editor), so green ones are drawn too, as see-through targets.
export function dangerSVG(grid, paint = false) {
  const g = dzClean(grid);
  let out = "";
  for (let r = 0; r < DZ_ROWS; r++) for (let c = 0; c < DZ_COLS; c++) {
    const v = g[r * DZ_COLS + c];
    if (v === "g" && !paint) continue;
    const b = dzGeom(r, c);
    out += `<rect class="dz dz-${v}" ${paint ? `data-dz="${r * DZ_COLS + c}"` : ""} x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/>`;
  }
  return `<g class="dz-layer${paint ? " paint" : ""}">${out}</g>`;
}

export function pitchSVG({ id, players, ball, target, half = "full", editable = false, tap = false, selected = null, showZones = true, grid = 0, cell = null, done = [], handles = false, ballDrag = false, kids = false, label = "Pitch diagram", dim = [], danger = "", paint = false }) {
  const vb = half === "top" ? "-1 -4 70 58" : half === "bottom" ? "-1 51 70 58" : "-1 -4 70 113";
  const stripes = Array.from({ length: 10 }, (_, i) => `<rect x="1" y="${1 + i * 10.3}" width="66" height="10.3" class="${i % 2 ? "s2" : "s1"}"/>`).join("");
  const lines = `<rect x="1" y="1" width="66" height="103" class="ln"/>
    <line x1="1" y1="52.5" x2="67" y2="52.5" class="ln"/><circle cx="34" cy="52.5" r="9.15" class="ln"/><circle cx="34" cy="52.5" r=".6" class="dot"/>
    <rect x="13.85" y="1" width="40.3" height="16.5" class="ln"/><rect x="24.85" y="1" width="18.3" height="5.5" class="ln"/><circle cx="34" cy="12" r=".6" class="dot"/>
    <rect x="13.85" y="87.5" width="40.3" height="16.5" class="ln"/><rect x="24.85" y="98.5" width="18.3" height="5.5" class="ln"/><circle cx="34" cy="93" r=".6" class="dot"/>
    <rect x="30.3" y="-1.4" width="7.4" height="2.4" class="goal"/><rect x="30.3" y="104" width="7.4" height="2.4" class="goal"/>`;
  let cells = "";
  if (grid) {
    for (let r = 0; r < grid; r++) for (let c = 0; c < grid; c++) {
      const k = cellKey(r, c), g = zoneGeom([(c * 100) / grid, (r * 100) / grid, ((c + 1) * 100) / grid, ((r + 1) * 100) / grid]);
      cells += `<rect class="cell${k === cell ? " on" : ""}" data-action="ballCell" data-pitch-id="${esc(id)}" data-cell="${k}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" role="button" aria-label="${esc(cellLabel(grid, k))}"/>`;
      if (done.includes(k)) cells += `<circle class="cell-done" cx="${r1(g.x + g.w - 2.2)}" cy="${r1(g.y + 2.2)}" r="1"/>`;
    }
    for (let i = 1; i < grid; i++) {
      cells += `<line class="gridln" x1="${X((i * 100) / grid)}" y1="1" x2="${X((i * 100) / grid)}" y2="104"/><line class="gridln" x1="1" y1="${Y((i * 100) / grid)}" x2="67" y2="${Y((i * 100) / grid)}"/>`;
    }
  }
  const zones = showZones ? players.filter((p) => p.zone).map((p) => zoneSVG(p, selected)).join("") : "";
  const sel = handles && selected ? players.find((p) => p.key === selected && p.zone) : null;
  const ppl = players.map((p) =>
    `<g class="pl${p.key === "gk" ? " gk" : ""}${p.key === selected ? " on" : ""}${dim.includes(p.key) ? " dim" : ""}" data-key="${esc(p.key)}" ${editable ? `data-drag="${esc(p.key)}"` : tap ? `data-action="pickRole" role="button" aria-label="${esc(p.name || p.abbr)}"` : ""} style="transform:translate(${X(p.xy[0])}px,${Y(p.xy[1])}px)">
      <circle r="3.2"/><text y="1.1">${esc(p.abbr)}</text>${p.kid || kids ? `<text class="kid" y="5.9">${esc(p.kid || "")}</text>` : ""}</g>`).join("");
  const arrow = ball && target ? `<line class="pass" x1="${X(ball[0])}" y1="${Y(ball[1])}" x2="${X(target[0])}" y2="${Y(target[1])}" marker-end="url(#ah-${esc(id)})"/>` : "";
  const tgt = target && editable ? `<g class="tgt" data-drag="target" style="transform:translate(${X(target[0])}px,${Y(target[1])}px)"><circle r="2.4"/></g>` : "";
  const b = ball ? `<g class="pball" ${editable || ballDrag ? `data-drag="ball"` : ""} style="transform:translate(${X(ball[0])}px,${Y(ball[1])}px)"><circle r="2.6" class="hit"/><circle r="1.6"/></g>` : "";
  return `<svg class="pitch${editable ? " editable" : ""}${selected ? " has-sel" : ""}${grid ? " gridded" : ""}" data-pitch="${esc(id)}" data-grid="${grid}" viewBox="${vb}" role="img" aria-label="${esc(label)}">
    <defs><marker id="ah-${esc(id)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ah"/></marker></defs>
    <rect x="-1" y="-4" width="70" height="113" class="bg"/>${stripes}${danger || paint ? dangerSVG(danger, paint) : ""}${lines}${cells}${zones}${arrow}${ppl}${tgt}${b}${sel ? handlesSVG(sel) : ""}</svg>`;
}

function setZone(svg, key, z) {
  const r = svg.querySelector(`rect[data-zone="${key}"]`);
  if (!r) return;
  const g = zoneGeom(z);
  r.setAttribute("width", g.w); r.setAttribute("height", g.h);
  r.style.transform = `translate(${g.x}px,${g.y}px)`;
  r.dataset.rect = z.join(",");
  CORNERS(z).forEach(([x, y], i) => { const h = svg.querySelector(`g.zh[data-drag="zc:${key}:${i}"]`); if (h) h.style.transform = `translate(${X(x)}px,${Y(y)}px)`; });
}

// Move existing markers and areas (so they glide with the CSS transition) instead of redrawing.
export function movePitch(svg, players, ball, cell) {
  for (const p of players) {
    const g = svg.querySelector(`g.pl[data-key="${p.key}"]`); if (g) g.style.transform = `translate(${X(p.xy[0])}px,${Y(p.xy[1])}px)`;
    if (p.zone) setZone(svg, p.key, p.zone);
  }
  const bg = svg.querySelector("g.pball"); if (bg && ball) bg.style.transform = `translate(${X(ball[0])}px,${Y(ball[1])}px)`;
  if (cell !== undefined) svg.querySelectorAll("rect.cell").forEach((c) => c.classList.toggle("on", c.dataset.cell === cell));
}

// Drag any [data-drag] marker inside a pitch: players, ball, pass target and area corners.
// onDrop(pitchId, dragKey, value) after a drag; onTap(pitchId, dragKey) when it was only tapped.
export function enablePitchDrag(onDrop, onTap = () => {}) {
  let cur = null;
  document.addEventListener("pointerdown", (e) => {
    const g = e.target.closest?.("svg.pitch [data-drag]");
    if (!g) return;
    e.preventDefault();
    const svg = g.ownerSVGElement;
    const key = g.dataset.drag;
    cur = { g, svg, id: svg.dataset.pitch, key, xy: null, x0: e.clientX, y0: e.clientY, moved: false };
    if (key.startsWith("zc:")) {
      const [, pk, i] = key.split(":");
      cur.zkey = pk; cur.corner = +i;
      cur.rect = svg.querySelector(`rect[data-zone="${pk}"]`)?.dataset.rect.split(",").map(Number);
    } else {
      const z = svg.querySelector(`rect[data-zone="${key}"]`);
      if (z && svg.classList.contains("editable")) { cur.rect = z.dataset.rect.split(",").map(Number); cur.start = toPct(svg, e.clientX, e.clientY); }
    }
    try { g.setPointerCapture(e.pointerId); } catch {}
  });
  document.addEventListener("pointermove", (e) => {
    if (!cur) return;
    if (!cur.moved && Math.hypot(e.clientX - cur.x0, e.clientY - cur.y0) < 6) return;
    cur.moved = true;
    cur.svg.classList.add("dragging");
    e.preventDefault();
    const xy = toPct(cur.svg, e.clientX, e.clientY);
    if (cur.zkey && cur.rect) {
      // Move one corner; the opposite corner stays put.
      const z = cur.rect, opp = CORNERS(z)[(cur.corner + 2) % 4];
      const nz = [Math.min(xy[0], opp[0]), Math.min(xy[1], opp[1]), Math.max(xy[0], opp[0]), Math.max(xy[1], opp[1])].map(r1);
      if (nz[2] - nz[0] < 4) nz[2] = Math.min(100, nz[0] + 4);
      if (nz[3] - nz[1] < 4) nz[3] = Math.min(100, nz[1] + 4);
      cur.xy = nz;
      setZone(cur.svg, cur.zkey, nz);
      return;
    }
    cur.xy = xy;
    cur.g.style.transform = `translate(${X(xy[0])}px,${Y(xy[1])}px)`;
    if (cur.rect && cur.start) {
      // The player's area moves with them.
      const dx = xy[0] - cur.start[0], dy = xy[1] - cur.start[1], z = cur.rect;
      const sx = clamp(dx, -z[0], 100 - z[2]), sy = clamp(dy, -z[1], 100 - z[3]);
      cur.zone = [z[0] + sx, z[1] + sy, z[2] + sx, z[3] + sy].map(r1);
      setZone(cur.svg, cur.key, cur.zone);
    }
    if (cur.key === "ball" || cur.key === "target") {
      const line = cur.svg.querySelector("line.pass");
      if (line) { if (cur.key === "ball") { line.setAttribute("x1", X(xy[0])); line.setAttribute("y1", Y(xy[1])); } else { line.setAttribute("x2", X(xy[0])); line.setAttribute("y2", Y(xy[1])); } }
    }
  }, { passive: false });
  const end = () => {
    if (!cur) return;
    const c = cur; cur = null;
    c.svg.classList.remove("dragging");
    if (!c.moved) { onTap(c.id, c.key); return; }
    if (c.zkey) { if (c.xy) onDrop(c.id, `zone:${c.zkey}`, c.xy); return; }
    if (c.xy) onDrop(c.id, c.key, c.xy, c.zone);
  };
  document.addEventListener("pointerup", end);
  document.addEventListener("pointercancel", end);
}

// Highlight one role on an existing pitch without redrawing it.
export function highlightRole(svg, key) {
  svg.classList.toggle("has-sel", !!key);
  svg.querySelectorAll("[data-key],[data-zone]").forEach((n) => n.classList.toggle("on", !!key && (n.dataset.key || n.dataset.zone) === key));
}

// Starting spots for a set play diagram, before the coach drags anyone.
const SP_RANGE = { top: [58, 92], bottom: [9, 40], full: [12, 46] };
export function setPlayPositions(positions, sp) {
  const t = setPlayType(sp.type);
  const outfield = positions.filter((p) => p.line >= 0).map((p) => ({ p, xy: autoPos(p, t.phase) }));
  const ys = outfield.map((o) => o.xy[1]);
  const lo = Math.min(...ys), hi = Math.max(...ys), [a, b] = SP_RANGE[t.half];
  const custom = sp.shape || {};
  const out = [];
  for (const p of positions) {
    let xy;
    if (t.raw) xy = autoPos(p, t.phase);
    else if (p.line < 0) { if (t.half === "top") continue; xy = [50, 3]; }
    else {
      const o = outfield.find((q) => q.p === p).xy;
      xy = [o[0], r1(hi === lo ? (a + b) / 2 : a + ((o[1] - lo) / (hi - lo)) * (b - a))];
    }
    out.push({ ...p, xy: Array.isArray(custom[p.key]) ? custom[p.key] : xy });
  }
  return out;
}
