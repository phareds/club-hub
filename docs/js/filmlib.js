// The club's formation videos: one for each main formation, for LUSC coaches, players and parents.
// Each video follows the ball from our goal kick to their goal, then back when we lose it, so players
// see where everyone runs (arrows) and the patch each covers. See films.js for what a scene holds.
// Coordinates: x 0 = left touchline, 100 = right; y 0 = our goal line, 100 = theirs.
//
// What each formation does is based on these junior coaching guides (read 20 Dec 2026):
// - Football Australia (FFA) National Curriculum: the four main moments; patient build-up from the back
//   through midfield; three lines making triangles; width; one of a pair supports, one keeps the balance;
//   1-4-3-3 roles (full backs receive in playing out and overlap, wingers start high and wide).
// - Football South Coast Club Coaching Handbook (9 to 13 year olds), built on the FFA curriculum.
// - US Soccer formation guides for 7v7 and 9v9 (outside backs support the attack, staggered midfielders).
// - Soccer Coach Weekly: the 7-a-side 2-3-1 and the 9-a-side 3-2-3.
// - Premier League "tactics explained": the 4-4-2, 4-4-2 diamond, 4-2-3-1 and 3-5-2.
import { cleanFilm, phaseShape } from "./films.js";

// When each player moves: the word in the narration that starts their move (see "cue" in films.js),
// and the word that starts the passes (go). Players not listed move as the part begins.
const ALL = (keys, w) => Object.fromEntries(keys.map((k) => [k, w]));
const CUES = {
  "7v7:2-3-1": {
    build: { cue: { ...ALL(["l0p0", "l0p1"], "defenders"), l1p1: "centre" }, go: "keeper" },
    mid: { cue: { ...ALL(["l1p1", "l2p0", "gk"], "steps"), ...ALL(["l0p0", "l0p1"], "push"), ...ALL(["l1p0", "l1p2"], "wide") }, go: "width" },
    att: { cue: { ...ALL(["l1p0", "l1p2"], "wide"), l2p0: "striker", l1p1: "centre" } },
    box: { cue: { l2p0: "striker", l1p0: "far", l1p1: "centre" }, go: "edge" },
    def: { cue: { ...ALL(["l1p0", "l1p2"], "drop"), l1p1: "centre" } },
    mistake: { cue: ALL(["l1p0", "l1p2"], "wide"), go: "four" },
  },
  "7v7:3-2-1": {
    build: { cue: { ...ALL(["l0p0", "l0p2"], "outside"), l0p1: "centre", ...ALL(["l1p0", "l1p1"], "midfielders") }, go: "lanes" },
    mid: { cue: { l0p2: "push", ...ALL(["l0p0", "l0p1"], "hold"), ...ALL(["l1p0", "l1p1"], "midfielders") }, go: "hold" },
    att: { cue: { l2p0: "striker", l1p1: "joins", l1p0: "stays" }, go: "holds" },
    box: { cue: { l2p0: "striker", l1p1: "attacking", l1p0: "other" }, go: "box" },
    def: { cue: { ...ALL(["l0p0", "l0p1", "l0p2"], "back"), ...ALL(["l1p0", "l1p1"], "midfielders") } },
    mistake: { cue: ALL(["l1p0", "l1p1"], "racing"), go: "gap" },
  },
  "7v7:2-2-2": {
    build: { cue: { ...ALL(["l0p0", "l0p1"], "defenders"), ...ALL(["l1p0", "l1p1"], "midfielders") }, go: "always" },
    mid: { cue: { ...ALL(["l1p0", "l1p1"], "drift"), ...ALL(["l2p0", "l2p1"], "forwards") }, go: "stretches" },
    att: { cue: { l2p0: "short", l2p1: "runs" }, go: "behind" },
    box: { cue: { l2p1: "forward", l2p0: "other", ...ALL(["l1p0", "l1p1"], "midfielders") }, go: "cut" },
    def: { cue: ALL(["l0p0", "l0p1", "l1p0", "l1p1", "l2p0", "l2p1"], "squeeze") },
    mistake: { cue: ALL(["l1p0", "l1p1"], "drifting"), go: "pass" },
  },
  "9v9:4-3-1": {
    build: { cue: { ...ALL(["l0p1", "l0p2"], "centre"), ...ALL(["l0p0", "l0p3"], "full"), l1p1: "drops" }, go: "show" },
    mid: { cue: { ...ALL(["l0p0", "l0p1", "l0p2", "l0p3"], "back"), l1p1: "centre" }, go: "switches" },
    att: { cue: { ...ALL(["l1p0", "l1p2"], "wide"), l2p0: "striker", l0p0: "overlap" } },
    box: { cue: { l2p0: "striker", l1p2: "far", l1p1: "centre", l1p0: "arrives" }, go: "waits" },
    def: { cue: { ...ALL(["l0p0", "l0p1", "l0p2", "l0p3"], "back"), ...ALL(["l1p0", "l1p1", "l1p2"], "midfielders"), l2p0: "striker" } },
    mistake: { cue: { ...ALL(["l1p0", "l1p1", "l1p2"], "drops"), l2p0: "striker" }, go: "clearance" },
  },
  "9v9:3-3-2": {
    build: { cue: { ...ALL(["l0p0", "l0p1", "l0p2"], "back"), ...ALL(["l1p0", "l1p1", "l1p2"], "midfield") }, go: "keeper" },
    mid: { go: "switch" },
    att: { cue: { l2p0: "drops", l2p1: "runs" }, go: "behind" },
    box: { cue: { ...ALL(["l2p0", "l2p1"], "hunt"), l1p0: "arrives" }, go: "cut" },
    def: { cue: { ...ALL(["l1p0", "l1p2"], "sprint"), ...ALL(["l0p0", "l0p1", "l0p2"], "beside"), l1p1: "centre" } },
    mistake: { cue: { ...ALL(["l1p0", "l1p2"], "stay"), l0p0: "dragged" } },
  },
  "9v9:3-2-3": {
    build: { cue: { ...ALL(["l0p0", "l0p2"], "wide"), l0p1: "centre", l1p0: "drops", l1p1: "midfielder" }, go: "take" },
    mid: { cue: { l0p1: "steps", ...ALL(["l0p0", "l0p2"], "push"), ...ALL(["l1p0", "l1p1"], "stay") }, go: "midfield" },
    att: { cue: { ...ALL(["l2p0", "l2p2"], "wingers"), l2p1: "striker" }, go: "stretches" },
    box: { cue: { l2p2: "winger", l2p1: "striker", l2p0: "other" }, at: { 1: "arrives" } },
    def: { cue: { ...ALL(["l2p0", "l2p2"], "wingers"), ...ALL(["l1p0", "l1p1"], "midfielders") } },
    mistake: { cue: ALL(["l2p0", "l2p2"], "wingers"), go: "run" },
  },
  "9v9:3-4-1": {
    build: { cue: { ...ALL(["l0p0", "l0p1", "l0p2"], "back"), ...ALL(["l1p1", "l1p2"], "centre"), ...ALL(["l1p0", "l1p3"], "wing-backs") }, go: "help" },
    mid: { cue: { l1p1: "gets", l1p2: "stays", ...ALL(["l1p0", "l1p3"], "wing-backs") }, go: "protect" },
    att: { cue: { l1p3: "carries", l2p0: "striker", l1p1: "attacking" } },
    box: { cue: { l1p1: "runs", l1p0: "far" }, go: "lays" },
    def: { cue: { ...ALL(["l1p0", "l1p3"], "wing-backs"), ...ALL(["l0p0", "l0p1", "l0p2"], "defenders") } },
    mistake: { cue: { l2p0: "striker" }, go: "cut" },
  },
  "11v11:4-4-2": {
    build: { cue: { ...ALL(["l0p1", "l0p2"], "centre"), ...ALL(["l0p0", "l0p3"], "full"), l1p1: "drops", l1p2: "stays" }, go: "take" },
    mid: { cue: ALL(["l0p0", "l0p1", "l0p2", "l0p3", "l1p0", "l1p1", "l1p2", "l1p3"], "step"), go: "switched" },
    att: { cue: { l1p0: "winger", l0p0: "Our", ...ALL(["l2p0", "l2p1"], "strikers") } },
    box: { cue: { l2p0: "One", l2p1: "other", l1p3: "winger", ...ALL(["l1p1", "l1p2"], "midfield") }, go: "waits" },
    def: { cue: { ...ALL(["l1p0", "l1p3"], "wingers"), ...ALL(["l2p0", "l2p1"], "strikers") } },
    mistake: { cue: ALL(["l1p0", "l1p1", "l1p2", "l1p3"], "midfield"), go: "play" },
  },
  "11v11:4-1-2-1-2": {
    build: { cue: { l1p0: "holding", ...ALL(["l0p1", "l0p2"], "centre"), ...ALL(["l0p0", "l0p3"], "full") }, go: "push" },
    mid: { cue: { ...ALL(["l2p0", "l2p1"], "shuttlers"), l3p0: "number" }, go: "space" },
    att: { cue: { ...ALL(["l4p0", "l4p1"], "strikers"), l2p0: "midfielder", ...ALL(["l0p0", "l0p3"], "full") }, go: "run" },
    box: { cue: { ...ALL(["l4p0", "l4p1"], "strikers"), l2p0: "shuttler", l1p0: "holding" }, go: "box" },
    def: { cue: { l2p0: "nearest" } },
    mistake: { cue: ALL(["l0p0", "l0p3"], "full") },
  },
  "11v11:4-3-3": {
    build: { cue: { ...ALL(["l0p1", "l0p2"], "centre"), ...ALL(["l0p0", "l0p3"], "full"), ...ALL(["l1p0", "l1p1", "l1p2"], "six") }, go: "shows" },
    mid: { cue: { l0p1: "carry", ...ALL(["l1p0", "l1p2"], "eights") }, go: "Into" },
    att: { cue: { ...ALL(["l2p0", "l2p2"], "wingers"), l2p1: "striker", ...ALL(["l1p0", "l1p2"], "eights") }, go: "support" },
    box: { cue: { l2p2: "winger", l2p1: "striker", l2p0: "cross" }, go: "finish" },
    def: { cue: { ...ALL(["l2p0", "l2p1", "l2p2"], "front"), ...ALL(["l1p0", "l1p1", "l1p2", "l0p0", "l0p1", "l0p2", "l0p3", "gk"], "press") } },
    mistake: { cue: { l2p1: "pressing" }, go: "passed" },
  },
  "11v11:3-5-2": {
    build: { cue: { ...ALL(["l0p0", "l0p1", "l0p2"], "back"), l1p2: "holding" }, go: "shows" },
    mid: { cue: { ...ALL(["l1p1", "l1p2", "l1p3"], "centre"), ...ALL(["l1p0", "l1p4"], "wing-backs") }, go: "almost" },
    att: { cue: { l1p4: "carries", ...ALL(["l2p0", "l2p1"], "strikers"), l1p3: "midfielder" } },
    box: { cue: { ...ALL(["l2p0", "l2p1"], "strikers"), l1p0: "far", l1p1: "holding" }, go: "arrives" },
    def: { cue: { ...ALL(["l1p0", "l1p4"], "wing-backs"), ...ALL(["l1p1", "l1p2", "l1p3"], "midfielders"), ...ALL(["l2p0", "l2p1"], "strikers") } },
    mistake: { cue: { l1p0: "wing-back" }, go: "behind" },
  },
  "11v11:4-2-3-1": {
    build: { cue: { ...ALL(["l0p1", "l0p2"], "centre"), ...ALL(["l0p0", "l0p3"], "full"), ...ALL(["l1p0", "l1p1"], "holding") }, go: "higher" },
    mid: { cue: { l2p1: "number" }, go: "space" },
    att: { cue: { ...ALL(["l2p0", "l2p2"], "wide"), ...ALL(["l0p0", "l0p3"], "full") }, go: "cut" },
    box: { cue: { l3p0: "striker", l2p0: "far", l2p1: "number" }, go: "full", at: { 1: "waits" } },
    def: { cue: { ...ALL(["l2p0", "l2p2"], "wide"), l2p1: "number", l3p0: "striker" } },
    mistake: { cue: ALL(["l1p0", "l1p1"], "racing"), go: "pass" },
  },
};

const RAW = [];
// One video. t holds the words and the formation's own moves for each moment of the game.
function add(format, formation, name, t) {
  const P = (ph, o = {}) => ({ ...phaseShape(format, formation, ph), ...o });
  const sc = (x) => ({ tag: x[0], head: x[1], sub: x[2], say: x[3] });
  const scenes = [
    { ...sc(t.intro), reset: true, cam: [50, 45, 1], ball: [50, 50], areas: true },
    { ...sc(t.build), moves: true, cam: [50, 28, 1.2], ball: "gk", ...t.buildX, pos: P("build", t.buildX?.pos) },
    { ...sc(t.mid), moves: true, cam: [50, 46, 1.1], ...t.midX, pos: P("mid", t.midX?.pos) },
    { ...sc(t.att), moves: true, cam: [50, 64, 1.12], ...t.attX, pos: P("att", t.attX?.pos) },
    { ...sc(t.box), moves: true, cam: [52, 80, 1.35], ...t.boxX, pos: P("box", t.boxX?.pos) },
    { ...sc(t.def), moves: true, cam: [46, 30, 1.15], areas: true, ...t.defX, pos: P("def", t.defX?.pos) },
    { ...sc(t.mistake), moves: true, ...t.mistakeX },
    { ...sc(t.recap), reset: true, moves: true, cam: [50, 45, 1], ball: [50, 50], areas: true },
  ];
  const C = CUES[`${format}:${formation}`] || {};
  ["build", "mid", "att", "box", "def", "mistake"].forEach((ph, j) => {
    const c = C[ph], sc2 = scenes[j + 1]; if (!c) return;
    if (c.cue) sc2.cue = c.cue;
    if (c.go) sc2.go = c.go;
    if (c.at) sc2.arrows = (sc2.arrows || []).map((a, i) => (c.at[i] ? { ...a, at: c.at[i] } : a));
  });
  RAW.push({ format, formation, name, film: { v: 1, id: `club${RAW.length + 1}`, title: `How the ${name} works`, where: "How it works", format, formation, from: `club:${format}:${formation}`, scenes } });
}

// =================== 7-a-side ===================
// 2-3-1 keys: gk, l0p0 LB, l0p1 RB, l1p0 LM, l1p1 CM, l1p2 RM, l2p0 ST
add("7v7", "2-3-1", "2-3-1", {
  intro: ["7-a-side", "The 2-3-1", "How it moves · from back to front", "The 2-3-1 is two at the back, three in the middle and one up top. Watch how the whole team moves as the ball goes forward from the back."],
  build: ["Goal kick", "Build from the back", "Defenders split · centre mid shows", "Goal kick. The two defenders split wide to the touchlines, and the centre mid drops in to show for the ball. Now the keeper always has a pass."],
  buildX: { pos: { l1p1: [44, 26] }, arrows: [{ k: "pass", a: "gk", b: "l0p0" }, { k: "pass", a: "l0p0", b: "l1p1" }], areas: ["l0p0", "l0p1", "l1p1"], tags: { l0p0: "Wide", l0p1: "Wide", l1p1: "Shows" } },
  mid: ["Into midfield", "Step up together", "Defenders push up · wide mids give width", "As the ball goes into midfield, the whole team steps up together. The defenders push up towards halfway, and the wide midfielders give us width."],
  midX: { arrows: [{ k: "pass", a: "l1p1", b: "l1p2" }], areas: ["l1p0", "l1p1", "l1p2"], tags: { l1p2: "Engine" } },
  att: ["Their half", "A front three", "Wide mids high · striker pins two", "In their half, the wide mids get high and wide, like a front three. The striker stays between their two defenders, and the centre mid sits behind to support."],
  attX: { pos: { l1p1: [50, 62] }, arrows: [{ k: "dribble", a: "l1p2", b: [90, 78] }], areas: ["l1p0", "l2p0", "l1p2"], tags: { l2p0: "Pins two", l1p1: "Support" } },
  box: ["The finish", "Get into the box", "Near post · far post · edge", "When the cross comes in, the striker attacks the near post, the far winger arrives at the back post, and the centre mid waits on the edge of the box."],
  boxX: { pos: { l2p0: [45, 90], l1p0: [62, 89], l1p1: [50, 76], l1p2: [90, 82] }, arrows: [{ k: "pass", a: "l1p2", b: "l2p0" }], tags: { l2p0: "Near post", l1p0: "Far post", l1p1: "Edge" } },
  def: ["We lose it", "Drop into a 4-1-1", "Wide mids drop in · hard to play through", "When we lose it, everyone gets back behind the ball. The wide mids drop in beside the defenders, so we defend as a back four with the centre mid in front."],
  defX: { pos: { l0p0: [36, 13], l0p1: [58, 13], l1p0: [16, 16], l1p2: [80, 16], l1p1: [46, 28], l2p0: [46, 44] }, ball: "ol1p1", tags: { l1p0: "Drops in", l1p2: "Drops in" } },
  mistake: ["The mistake", "Not tracking back", "Two defenders left against four", "The biggest mistake? Wide midfielders who don't track back. Then our two defenders are left against four attackers."],
  mistakeX: { cam: [50, 32, 1.2], pos: { l1p0: [14, 50], l1p2: [86, 50], ol1p0: [84, 26], ol1p2: [16, 28] }, ball: "ol1p2", arrows: [{ k: "pass", a: "ol1p1", b: "ol1p2" }], bad: ["l1p0", "l1p2"], tags: { l1p0: "Stayed up", l1p2: "Stayed up" }, zones: [{ r: [0, 6, 100, 36], t: "bad", label: "4 v 2" }] },
  recap: ["Send it to your team", "The 2-3-1", "Spread out · step up · get back", "So that's the 2-3-1. Spread out when we have it, step up together as the ball goes forward, and everyone gets back when we lose it."],
});

// 3-2-1 keys: gk, l0p0 LB, l0p1 CB, l0p2 RB, l1p0 LM, l1p1 RM, l2p0 ST
add("7v7", "3-2-1", "3-2-1", {
  intro: ["7-a-side", "The 3-2-1", "Solid at the back · how it moves", "The 3-2-1 is three defenders, two midfielders and one striker. It's solid at the back. Watch how it moves as the ball goes forward."],
  build: ["Goal kick", "Build from the back", "Outside defenders wide · mids staggered", "Goal kick. The outside defenders go wide, the centre back stays central, and the two midfielders stagger, one higher than the other, to make passing lanes."],
  buildX: { pos: { l0p0: [12, 16], l0p1: [50, 9], l0p2: [88, 16], l1p0: [40, 28], l1p1: [62, 36] }, arrows: [{ k: "pass", a: "gk", b: "l0p0" }, { k: "pass", a: "l0p0", b: "l1p0" }], areas: ["l0p0", "l0p1", "l0p2"], tags: { l1p0: "Lower", l1p1: "Higher" } },
  mid: ["Into midfield", "One defender pushes on", "The other two hold", "In midfield, one wide defender can push on to help, while the other two hold. The midfielders stay staggered: one goes, one stays."],
  midX: { pos: { l0p0: [32, 28], l0p1: [54, 26], l0p2: [84, 44], l1p0: [40, 44], l1p1: [62, 56] }, arrows: [{ k: "pass", a: "l1p0", b: "l0p2" }], areas: ["l0p2", "l1p0", "l1p1"], tags: { l0p2: "Pushes on" } },
  att: ["Their half", "Hold it up", "Striker holds · help arrives", "In their half, the striker holds the ball up while help arrives. One midfielder joins the attack, and the other stays back for balance."],
  attX: { pos: { l2p0: [50, 84], l1p1: [60, 74], l1p0: [42, 58], l0p2: [88, 74] }, arrows: [{ k: "pass", a: "l0p2", b: "l2p0" }], areas: ["l2p0", "l1p1", "l1p0"], tags: { l2p0: "Hold it", l1p0: "Balance" } },
  box: ["The finish", "Two in the box", "Striker and midfielder attack", "When the cross comes, the striker and the attacking midfielder get into the box. The other midfielder stays on the edge, ready if it comes back out."],
  boxX: { pos: { l2p0: [46, 90], l1p1: [60, 88], l1p0: [48, 72], l0p2: [88, 84] }, arrows: [{ k: "pass", a: "l2p0", b: "l0p2" }, { k: "pass", a: "l0p2", b: "l1p1" }], tags: { l2p0: "Near post", l1p1: "Far post", l1p0: "Edge" } },
  def: ["We lose it", "Narrow and compact", "Back three tuck in · mids in front", "When we lose it, the back three get narrow and the two midfielders sit right in front of them. It's very hard to play through the middle."],
  defX: { pos: { l0p0: [26, 13], l0p1: [44, 11], l0p2: [62, 13], l1p0: [34, 26], l1p1: [54, 26], l2p0: [44, 42] }, ball: "ol1p1" },
  mistake: ["The mistake", "A gap in the middle", "Both midfielders go forward", "The big mistake is both midfielders racing forward. That leaves a huge gap right in front of our defence."],
  mistakeX: { cam: [50, 38, 1.2], pos: { l1p0: [36, 60], l1p1: [62, 60], ol1p1: [50, 48] }, arrows: [{ k: "dribble", a: "ol1p1", b: [50, 33] }], bad: ["l1p0", "l1p1"], zones: [{ r: [22, 24, 78, 46], t: "bad", label: "Gap" }] },
  recap: ["Send it to your team", "The 3-2-1", "3 at the back · 2 in the middle · 1 up top", "That's the 3-2-1. Three at the back, two in the middle, one up top. If one midfielder goes forward, the other stays."],
});

// 2-2-2 keys: gk, l0p0 LB, l0p1 RB, l1p0 LM, l1p1 RM, l2p0 LF, l2p1 RF
add("7v7", "2-2-2", "2-2-2", {
  intro: ["7-a-side", "The 2-2-2", "Three pairs · always a partner", "The 2-2-2 is three pairs: two defenders, two midfielders and two forwards. Everyone has a partner. Watch how the pairs move as the ball goes forward."],
  build: ["Goal kick", "Build from the back", "Defenders split · mids at two heights", "Goal kick. The defenders split wide, and the two midfielders come short at different heights, so there's always a pass on."],
  buildX: { pos: { l1p0: [38, 26], l1p1: [62, 34], l2p0: [36, 52], l2p1: [64, 56] }, arrows: [{ k: "pass", a: "gk", b: "l0p1" }, { k: "pass", a: "l0p1", b: "l1p1" }], areas: ["l0p0", "l0p1", "l1p0", "l1p1"] },
  mid: ["Into midfield", "Midfielders go wide", "Stretch them · open the middle", "As we move up, the midfielders drift out to the touchlines. That stretches their team and opens up the middle for our forwards."],
  midX: { pos: { l1p0: [13, 48], l1p1: [87, 50], l2p0: [40, 66], l2p1: [60, 70] }, arrows: [{ k: "pass", a: "l1p1", b: "l0p1" }, { k: "pass", a: "l0p1", b: "l1p0" }], areas: ["l1p0", "l1p1"], tags: { l1p0: "Wide", l1p1: "Wide" } },
  att: ["Their half", "One short, one long", "Forwards split up", "In their half, the two forwards split up. One comes short for the ball, and the other runs in behind their defence."],
  attX: { pos: { l2p0: [36, 70], l2p1: [62, 88], l1p0: [12, 66] }, arrows: [{ k: "pass", a: "l1p0", b: "l2p1" }], areas: ["l2p0", "l2p1"], tags: { l2p0: "Short", l2p1: "In behind" } },
  box: ["The finish", "Cut it back", "Everyone arrives", "When a forward gets in behind, they look to cut it back. The other forward and both midfielders arrive to finish."],
  boxX: { pos: { l2p1: [70, 88], l2p0: [48, 82], l1p0: [32, 80], l1p1: [62, 74] }, arrows: [{ k: "pass", a: "l2p1", b: "l2p0" }], tags: { l2p0: "Shoot", l1p0: "Arrives" } },
  def: ["We lose it", "Squeeze together", "Pairs close · no gaps", "When we lose it, the pairs squeeze close together behind the ball, so there are no big gaps for them to pass through."],
  defX: { pos: { l0p0: [38, 14], l0p1: [58, 14], l1p0: [36, 28], l1p1: [58, 28], l2p0: [40, 42], l2p1: [56, 42] }, ball: "ol1p1" },
  mistake: ["The mistake", "Partners split up", "Too far apart · one pass beats both", "The mistake is partners drifting too far apart. Then one pass splits them, and beats both of them."],
  mistakeX: { cam: [50, 34, 1.3], pos: { l1p0: [12, 32], l1p1: [88, 32] }, ball: [50, 26], arrows: [{ k: "pass", a: "ol1p1", b: [50, 26] }], bad: ["l1p0", "l1p1"], zones: [{ r: [26, 22, 74, 40], t: "bad", label: "Gap" }] },
  recap: ["Send it to your team", "The 2-2-2", "Three pairs · always close", "That's the 2-2-2. Three pairs who move together, always close enough to help each other."],
});

// =================== 9-a-side ===================
// 4-3-1 keys: gk, l0p0 LB, l0p1 LCB, l0p2 RCB, l0p3 RB, l1p0 LM, l1p1 CM, l1p2 RM, l2p0 ST
add("9v9", "4-3-1", "4-3-1", {
  intro: ["9-a-side", "The 4-3-1", "A back four · a strong middle", "The 4-3-1 is a back four, three in midfield and one striker. Watch how it moves as the ball goes forward from the back."],
  build: ["Goal kick", "Build from the back", "Centre backs split · full backs wide", "Goal kick. The centre backs split either side of the box, the full backs go high and wide, and the centre mid drops in to show."],
  buildX: { pos: { l0p1: [28, 10], l0p2: [72, 10], l1p1: [50, 26] }, arrows: [{ k: "pass", a: "gk", b: "l0p1" }, { k: "pass", a: "l0p1", b: "l1p1" }], areas: ["l0p0", "l0p1", "l0p2", "l0p3"], tags: { l1p1: "Shows" } },
  mid: ["Into midfield", "Switch the play", "Back four step up · centre mid switches", "Into midfield, the back four step up together. The centre mid holds the middle, and switches the play from one side to the other."],
  midX: { arrows: [{ k: "pass", a: "l1p1", b: "l1p0" }], areas: ["l1p0", "l1p1", "l1p2"], tags: { l1p1: "Switch it" } },
  att: ["Their half", "Full back overlaps", "Wide mids support the striker", "In their half, the wide midfielders get forward to support the striker. A full back can overlap to make an extra player out wide."],
  attX: { pos: { l1p0: [20, 76], l1p2: [80, 74], l0p0: [10, 66] }, arrows: [{ k: "run", a: "l0p0", b: [8, 82] }, { k: "pass", a: "l1p0", b: "l0p0" }], areas: ["l1p0", "l0p0", "l2p0"], tags: { l0p0: "Overlap" } },
  box: ["The finish", "Cross it in", "Near post · far post · edge", "The cross goes in. The striker attacks the near post, the far wide midfielder arrives late, and the centre mid waits on the edge."],
  boxX: { pos: { l0p0: [8, 84], l2p0: [42, 90], l1p2: [62, 90], l1p0: [26, 80], l1p1: [50, 76] }, arrows: [{ k: "pass", a: "l0p0", b: "l2p0" }], tags: { l2p0: "Near post", l1p2: "Far post", l1p1: "Edge" } },
  def: ["We lose it", "Two lines close together", "Back four · three in front", "When we lose it, we defend in two lines close together: the back four, with the three midfielders just in front. The striker stays up for the next attack."],
  defX: { ball: "ol1p1" },
  mistake: ["The mistake", "A striker on their own", "Midfield drops too deep", "The mistake is a midfield that drops too deep. Then the striker is on their own, and every clearance comes straight back."],
  mistakeX: { cam: [50, 46, 1.1], pos: { l1p0: [28, 20], l1p1: [50, 19], l1p2: [72, 20], l2p0: [50, 62] }, ball: [50, 62], arrows: [{ k: "pass", a: "l0p1", b: [50, 62] }], bad: ["l2p0"], tags: { l2p0: "Alone" }, zones: [{ r: [20, 26, 80, 54], t: "bad", label: "Gap" }] },
  recap: ["Send it to your team", "The 4-3-1", "4 at the back · 3 in the middle · 1 up top", "That's the 4-3-1. A back four that steps up together, a busy midfield three, and a striker who's never left alone."],
});

// 3-3-2 keys: gk, l0p0 LB, l0p1 CB, l0p2 RB, l1p0 LM, l1p1 CM, l1p2 RM, l2p0 LF, l2p1 RF
add("9v9", "3-3-2", "3-3-2", {
  intro: ["9-a-side", "The 3-3-2", "Balanced · two up top", "The 3-3-2 is three at the back, three in midfield and two strikers. Watch how it moves as the ball goes forward from the back."],
  build: ["Goal kick", "Build from the back", "Back three spread · options in front", "Goal kick. The back three spread right across the pitch, so the keeper always has a pass, and the midfield three give options in front."],
  buildX: { pos: { l0p0: [14, 16], l0p1: [50, 9], l0p2: [86, 16], l1p1: [50, 28] }, arrows: [{ k: "pass", a: "gk", b: "l0p2" }, { k: "pass", a: "l0p2", b: "l1p2" }], areas: ["l0p0", "l0p1", "l0p2"] },
  mid: ["Into midfield", "Switch the play", "The centre mid is the key", "In midfield, the centre mid is the key. When one side gets crowded, they switch the play to the other side."],
  midX: { arrows: [{ k: "pass", a: "l1p2", b: "l1p1" }, { k: "pass", a: "l1p1", b: "l1p0" }], areas: ["l1p0", "l1p1", "l1p2"], tags: { l1p1: "Switch it" } },
  att: ["Their half", "The strikers pair up", "One short · one in behind", "In their half, the two strikers work as a pair. One drops short to link the play, and the other runs in behind."],
  attX: { pos: { l2p0: [40, 68], l2p1: [62, 88], l1p0: [14, 70] }, arrows: [{ k: "pass", a: "l1p0", b: "l2p1" }], areas: ["l2p0", "l2p1"], tags: { l2p0: "Short", l2p1: "In behind" } },
  box: ["The finish", "Hunt the goal together", "Cut back · far mid arrives", "Then they hunt the goal together. The ball is cut back, and the wide midfielder on the far side arrives as an extra runner."],
  boxX: { pos: { l2p1: [70, 88], l2p0: [46, 86], l1p0: [32, 88], l1p1: [52, 74] }, arrows: [{ k: "pass", a: "l2p1", b: "l2p0" }], tags: { l2p0: "Shoot", l1p0: "Arrives" } },
  def: ["We lose it", "Five across", "Wide mids sprint back", "When we lose it, the wide midfielders sprint back beside the back three, so we defend five across, with the centre mid in front."],
  defX: { pos: { l1p0: [10, 18], l1p2: [80, 18], l0p0: [27, 13], l0p1: [44, 11], l0p2: [61, 13], l1p1: [44, 28], l2p0: [36, 42], l2p1: [54, 44] }, ball: "ol1p1", tags: { l1p0: "Back", l1p2: "Back" } },
  mistake: ["The mistake", "Wide mids stay high", "The back three get dragged wide", "The mistake is wide midfielders who stay high when we lose it. Then our back three get dragged wide, and the middle opens up."],
  mistakeX: { cam: [50, 30, 1.2], pos: { l1p0: [14, 56], l1p2: [86, 56], l0p0: [10, 22], ol1p2: [14, 30] }, ball: "ol1p2", bad: ["l1p0", "l1p2"], tags: { l1p0: "Stayed up" }, zones: [{ r: [26, 10, 74, 32], t: "bad", label: "Open" }] },
  recap: ["Send it to your team", "The 3-3-2", "3 at the back · 3 in the middle · 2 up top", "That's the 3-3-2. A back three that spreads out, a midfield that covers the width, and two strikers who hunt as a pair."],
});

// 3-2-3 keys: gk, l0p0 LB, l0p1 CB, l0p2 RB, l1p0 LM, l1p1 RM, l2p0 LW, l2p1 ST, l2p2 RW
add("9v9", "3-2-3", "3-2-3", {
  intro: ["9-a-side", "The 3-2-3", "Attack with three · wingers wide", "The 3-2-3 is three at the back, two in midfield and three up front. Watch how it moves as the ball goes forward from the back."],
  build: ["Goal kick", "Build from the back", "Wide defenders split · a mid drops in", "Goal kick. The wide defenders split, the centre back moves off centre, and a midfielder drops into the gap to take the ball from the keeper."],
  buildX: { pos: { l0p0: [12, 16], l0p1: [58, 10], l0p2: [88, 16], l1p0: [38, 26], l1p1: [62, 34] }, arrows: [{ k: "pass", a: "gk", b: "l1p0" }], areas: ["l0p0", "l0p1", "l0p2", "l1p0"], tags: { l1p0: "Drops in" } },
  mid: ["Into midfield", "Centre back steps up", "Wide defenders push on", "Once the ball is past the back line, the centre back steps up into midfield and the wide defenders push on. The two midfielders stay ahead to give options."],
  midX: { pos: { l0p1: [50, 36], l0p0: [14, 44], l0p2: [86, 44], l1p0: [40, 54], l1p1: [62, 58] }, arrows: [{ k: "pass", a: "l1p0", b: "l0p1" }, { k: "pass", a: "l0p1", b: "l1p1" }], areas: ["l0p1", "l1p0", "l1p1"], tags: { l0p1: "Steps up" } },
  att: ["Their half", "Wingers on the line", "Stretch them · gaps for the striker", "In their half, the wingers hold the width on the touchlines. That stretches their defence and leaves gaps for our striker to run into."],
  attX: { pos: { l2p0: [9, 78], l2p2: [91, 78], l2p1: [50, 86] }, arrows: [{ k: "pass", a: "l1p1", b: "l2p2" }], areas: ["l2p0", "l2p1", "l2p2"], tags: { l2p0: "Winger", l2p2: "Winger" } },
  box: ["The finish", "Cross it in", "Near post · far post", "When a winger gets past their defender, the striker attacks the near post and the other winger arrives at the far post."],
  boxX: { pos: { l2p1: [44, 91], l2p0: [62, 92], l1p1: [52, 78] }, arrows: [{ k: "dribble", a: "l2p2", b: [88, 88] }, { k: "pass", a: "l2p2", b: "l2p1" }], tags: { l2p1: "Near post", l2p0: "Far post" } },
  def: ["We lose it", "Wingers come back", "Help the midfield pair", "When we lose it, the wingers sprint back to help the two midfielders, so we're never outnumbered in the middle."],
  defX: { pos: { l2p0: [18, 34], l2p2: [70, 34], l1p0: [34, 26], l1p1: [54, 26], l0p0: [26, 12], l0p1: [44, 10], l0p2: [62, 12], l2p1: [44, 46] }, ball: "ol1p1", tags: { l2p0: "Back to help", l2p2: "Back to help" } },
  mistake: ["The mistake", "Two against three", "Midfield pair overrun", "The mistake is wingers who stay forward. Then our two midfielders face three of theirs, and they run straight through us."],
  mistakeX: { cam: [50, 40, 1.2], pos: { l2p0: [12, 70], l2p2: [88, 70], ol1p1: [50, 46], ol1p0: [70, 44], ol1p2: [30, 44] }, arrows: [{ k: "dribble", a: "ol1p1", b: [50, 30] }], bad: ["l1p0", "l1p1"], zones: [{ r: [20, 30, 80, 50], t: "bad", label: "3 v 2" }] },
  recap: ["Send it to your team", "The 3-2-3", "Attack with three · defend with everyone", "That's the 3-2-3. Wingers wide, a busy midfield pair, and a back three that keeps it calm. Attack with three, defend with everyone."],
});

// 3-4-1 keys: gk, l0p0 LB, l0p1 CB, l0p2 RB, l1p0 LM, l1p1 LCM, l1p2 RCM, l1p3 RM, l2p0 ST
add("9v9", "3-4-1", "3-4-1", {
  intro: ["9-a-side", "The 3-4-1", "Win the middle · four across", "The 3-4-1 is three at the back, four across the middle and one striker. Watch how it moves as the ball goes forward from the back."],
  build: ["Goal kick", "Build from the back", "Back three spread · wing-backs high", "Goal kick. The back three spread out, the two centre mids drop in to help, and the wing-backs stay high and wide."],
  buildX: { pos: { l0p0: [16, 14], l0p1: [50, 9], l0p2: [84, 14], l1p1: [42, 26], l1p2: [58, 32], l1p0: [8, 40], l1p3: [92, 40] }, arrows: [{ k: "pass", a: "gk", b: "l0p1" }, { k: "pass", a: "l0p1", b: "l1p1" }], areas: ["l0p0", "l0p1", "l0p2", "l1p1", "l1p2"] },
  mid: ["Into midfield", "One goes · one stays", "Wing-backs push on", "Into midfield, one centre mid gets forward and the other stays to protect the back three. The wing-backs push on up the touchlines."],
  midX: { pos: { l1p0: [8, 60], l1p3: [92, 60], l1p1: [44, 58], l1p2: [58, 40] }, arrows: [{ k: "pass", a: "l1p1", b: "l1p2" }, { k: "pass", a: "l1p2", b: "l1p3" }], areas: ["l1p0", "l1p1", "l1p2", "l1p3"], tags: { l1p1: "Goes", l1p2: "Stays" } },
  att: ["Their half", "Hold it up", "Wing-back carries · mid supports", "In their half, the wing-back carries it forward, the striker holds it up, and the attacking centre mid arrives to support."],
  attX: { pos: { l2p0: [50, 86], l1p1: [46, 72], l1p0: [10, 76] }, arrows: [{ k: "dribble", a: "l1p3", b: [90, 78] }, { k: "pass", a: "l1p3", b: "l2p0" }], areas: ["l2p0", "l1p1", "l1p3"], tags: { l2p0: "Hold it" } },
  box: ["The finish", "Lay it back · shoot", "Far wing-back arrives", "The striker lays it back, and the midfielder runs onto it to shoot. The far wing-back gets into the box for anything loose."],
  boxX: { pos: { l2p0: [52, 88], l1p1: [46, 78], l1p0: [30, 88] }, arrows: [{ k: "pass", a: "l2p0", b: "l1p1" }], tags: { l1p1: "Shoot", l1p0: "Arrives" } },
  def: ["We lose it", "Drop into a back five", "Wing-backs drop · hard to break", "When we lose it, the wing-backs drop back beside the defenders and we become a back five. That's very hard to break down."],
  defX: { pos: { l1p0: [8, 16], l1p3: [80, 16], l0p0: [26, 12], l0p1: [42, 10], l0p2: [58, 12], l1p1: [34, 28], l1p2: [52, 28], l2p0: [44, 46] }, ball: "ol1p1", tags: { l1p0: "Drops", l1p3: "Drops" } },
  mistake: ["The mistake", "Striker cut off", "The midfield doesn't push up", "The mistake is a midfield that never pushes up. The striker gets cut off, and we can't keep the ball."],
  mistakeX: { cam: [50, 46, 1.1], pos: { l2p0: [50, 66] }, ball: [50, 66], arrows: [{ k: "pass", a: "l0p1", b: [50, 66] }], bad: ["l2p0"], tags: { l2p0: "Cut off" }, zones: [{ r: [24, 34, 76, 58], t: "bad", label: "Gap" }] },
  recap: ["Send it to your team", "The 3-4-1", "Win the middle · use the wing-backs", "That's the 3-4-1. Win the middle, use the wing-backs, and make sure the striker always has help."],
});

// =================== 11-a-side ===================
// 4-4-2 keys: gk, l0p0 LB, l0p1 LCB, l0p2 RCB, l0p3 RB, l1p0 LM, l1p1 LCM, l1p2 RCM, l1p3 RM, l2p0 LF, l2p1 RF
add("11v11", "4-4-2", "4-4-2 with wingers", {
  intro: ["11-a-side", "The 4-4-2", "With wingers · two banks of four", "The 4-4-2 with wingers is two banks of four, with two strikers up top. Watch how it moves as the ball goes forward from the back."],
  build: ["Goal kick", "Build from the back", "Centre backs split · one mid drops", "Goal kick. The centre backs split, the full backs go wide, and one centre mid drops to take the ball while the other stays higher."],
  buildX: { pos: { l0p1: [30, 10], l0p2: [70, 10], l1p1: [42, 26], l1p2: [58, 36] }, arrows: [{ k: "pass", a: "gk", b: "l0p2" }, { k: "pass", a: "l0p2", b: "l1p1" }], areas: ["l0p0", "l0p1", "l0p2", "l0p3"], tags: { l1p1: "Drops", l1p2: "Higher" } },
  mid: ["Into midfield", "Switch it wide", "Both banks step up", "Into midfield, both banks of four step up together, and the ball is switched out to the winger on the far side."],
  midX: { arrows: [{ k: "pass", a: "l1p1", b: "l0p1" }, { k: "pass", a: "l0p1", b: "l1p0" }], areas: ["l1p0", "l1p1", "l1p2", "l1p3"] },
  att: ["Their half", "Winger takes them on", "Full back supports underneath", "In their half, the winger takes on their full back. Our full back gives support just behind, and the two strikers keep their centre backs busy."],
  attX: { pos: { l0p0: [16, 66], l2p0: [44, 86], l2p1: [60, 84] }, arrows: [{ k: "dribble", a: "l1p0", b: [10, 82] }], areas: ["l1p0", "l0p0", "l2p0", "l2p1"], tags: { l1p0: "Winger", l0p0: "Support" } },
  box: ["The finish", "Near post · far post", "Far winger arrives", "The cross goes in. One striker attacks the near post, the other the far post, the far winger arrives late, and the midfield waits on the edge."],
  boxX: { pos: { l1p0: [10, 84], l2p0: [42, 90], l2p1: [60, 92], l1p3: [74, 86], l1p1: [44, 76], l1p2: [58, 74] }, arrows: [{ k: "pass", a: "l1p0", b: "l2p0" }], tags: { l2p0: "Near post", l2p1: "Far post", l1p3: "Arrives" } },
  def: ["We lose it", "Two banks of four", "Compact · strikers push them wide", "When we lose it, the wingers drop in and we defend in two banks of four, close together. The strikers push them out wide."],
  defX: { ball: "ol1p1" },
  mistake: ["The mistake", "A gap between the lines", "Midfield too far from defence", "The mistake is a gap between the two banks. If the midfield pushes up and the defence stays deep, they'll play straight into that space."],
  mistakeX: { cam: [50, 34, 1.2], pos: { l1p0: [16, 46], l1p1: [38, 46], l1p2: [62, 46], l1p3: [84, 46], ol2p0: [44, 30] }, ball: "ol2p0", arrows: [{ k: "pass", a: "ol1p1", b: "ol2p0" }], bad: ["l1p1", "l1p2"], zones: [{ r: [12, 22, 88, 40], t: "bad", label: "Gap" }] },
  recap: ["Send it to your team", "The 4-4-2", "Two banks of four · two up top", "That's the 4-4-2 with wingers. Wingers who stay wide, two strikers who work as a pair, and two banks of four that move together."],
});

// 4-1-2-1-2 keys: gk, l0p0 LB, l0p1 LCB, l0p2 RCB, l0p3 RB, l1p0 DM, l2p0 LCM, l2p1 RCM, l3p0 AM, l4p0 LF, l4p1 RF
add("11v11", "4-1-2-1-2", "4-4-2 diamond", {
  intro: ["11-a-side", "The 4-4-2 diamond", "Narrow · own the middle", "The 4-4-2 diamond puts four midfielders in a diamond shape, with two strikers in front. Watch how it moves as the ball goes forward from the back."],
  build: ["Goal kick", "Build from the back", "Holding mid drops in · full backs go", "Goal kick. The holding mid drops in between the centre backs, so both full backs can push high and wide."],
  buildX: { pos: { l0p1: [28, 12], l0p2: [72, 12], l1p0: [50, 14], l0p0: [8, 30], l0p3: [92, 30] }, arrows: [{ k: "pass", a: "gk", b: "l1p0" }, { k: "pass", a: "l1p0", b: "l0p3" }], areas: ["l0p1", "l1p0", "l0p2"], tags: { l1p0: "Drops in" } },
  mid: ["Into midfield", "Shuttlers and the 10", "Inside channels · between the lines", "Into midfield, the two shuttlers work the inside channels, and the number ten finds space between their midfield and defence."],
  midX: { pos: { l2p0: [32, 46], l2p1: [68, 46], l3p0: [50, 58], l0p0: [8, 52], l0p3: [92, 52] }, arrows: [{ k: "pass", a: "l0p3", b: "l2p1" }, { k: "pass", a: "l2p1", b: "l3p0" }], areas: ["l2p0", "l2p1", "l3p0"], tags: { l3p0: "Number 10" } },
  att: ["Their half", "Strikers split", "Open the middle · full backs give width", "In their half, the strikers split wide, which opens the middle for a midfielder to run through. The full backs give us all our width."],
  attX: { pos: { l4p0: [30, 84], l4p1: [70, 84], l3p0: [50, 72], l2p0: [42, 80], l0p0: [8, 72], l0p3: [92, 72] }, arrows: [{ k: "pass", a: "l3p0", b: "l2p0" }], areas: ["l4p0", "l4p1", "l2p0"], tags: { l4p0: "Split", l4p1: "Split" } },
  box: ["The finish", "Through the middle", "Holding mid keeps balance", "The ball goes through, and both strikers and the shuttler attack the box. The holding mid stays back for balance."],
  boxX: { pos: { l2p0: [44, 86], l4p1: [62, 92], l4p0: [40, 92], l1p0: [50, 58] }, arrows: [{ k: "pass", a: "l2p0", b: "l4p1" }], tags: { l4p1: "Shoot", l1p0: "Balance" } },
  def: ["We lose it", "Squeeze the middle", "Force them wide", "When we lose it, the diamond stays narrow and squeezes the middle. We let them go wide, then the nearest shuttler closes them down."],
  defX: { pos: { l2p0: [22, 32], l2p1: [56, 30], l3p0: [46, 40], l1p0: [46, 24], l4p0: [38, 48], l4p1: [54, 48], ol1p3: [12, 36] }, ball: "ol1p3", tags: { l2p0: "Closes" } },
  mistake: ["The mistake", "Full backs caught upfield", "Nobody covers the wings", "The mistake is both full backs up the pitch when we lose it. The diamond is narrow, so the wings are wide open."],
  mistakeX: { cam: [50, 32, 1.1], pos: { l0p0: [8, 62], l0p3: [92, 62], ol1p3: [14, 30], ol1p0: [86, 30] }, ball: "ol1p3", bad: ["l0p0", "l0p3"], zones: [{ r: [0, 10, 24, 44], t: "bad", label: "Open" }, { r: [76, 10, 100, 44], t: "bad", label: "Open" }] },
  recap: ["Send it to your team", "The diamond", "Holding mid · two shuttlers · a 10", "That's the diamond. A holding mid, two shuttlers, a number ten and two strikers, with full backs who give us width, one at a time."],
});

// 4-3-3 keys: gk, l0p0 LB, l0p1 LCB, l0p2 RCB, l0p3 RB, l1p0 LM, l1p1 CM, l1p2 RM, l2p0 LW, l2p1 ST, l2p2 RW
add("11v11", "4-3-3", "4-3-3", {
  intro: ["11-a-side", "The 4-3-3", "Keep the ball · press together", "The 4-3-3 is a back four, a midfield three and a front three. Watch how it moves as the ball goes forward from the back."],
  build: ["Goal kick", "Play out from the back", "Centre backs split · six shows", "Goal kick. The centre backs split, the keeper joins in, the full backs go high and wide, and the number six shows in front."],
  buildX: { pos: { l0p1: [26, 9], l0p2: [74, 9], l0p0: [8, 28], l0p3: [92, 28], l1p1: [50, 22], l1p0: [32, 40], l1p2: [68, 40] }, arrows: [{ k: "pass", a: "gk", b: "l0p2" }, { k: "pass", a: "l0p2", b: "l1p1" }], areas: ["l0p1", "l0p2", "l1p1"], tags: { l0p1: "Split", l0p2: "Split", l1p1: "Six" } },
  mid: ["Into midfield", "Triangles everywhere", "Centre back carries · eights find gaps", "Into midfield, a centre back can carry the ball forward to make an extra player. The eights find gaps, making triangles all over the pitch."],
  midX: { arrows: [{ k: "pass", a: "l1p1", b: "l0p1" }, { k: "dribble", a: "l0p1", b: [34, 42] }], areas: ["l1p0", "l1p1", "l1p2"], tags: { l1p0: "Eight", l1p2: "Eight" } },
  att: ["Their half", "High and wide", "Wingers stretch · striker pins", "In their half, the wingers stay high and wide to stretch them. The striker pins their centre backs, and the eights get forward to support."],
  attX: { pos: { l1p0: [30, 64] }, arrows: [{ k: "pass", a: "l0p1", b: "l1p0" }, { k: "pass", a: "l1p0", b: "l2p0" }], areas: ["l2p0", "l2p1", "l2p2"], tags: { l2p1: "Pins" } },
  box: ["The finish", "Far winger comes inside", "Striker near post", "The cross comes from one wing, and the winger on the other side comes inside to finish. The striker attacks the near post."],
  boxX: { pos: { l2p0: [10, 86], l2p2: [62, 90], l2p1: [44, 91], l1p0: [36, 76], l1p2: [60, 74] }, arrows: [{ k: "pass", a: "l2p0", b: "l2p2" }], tags: { l2p2: "Comes inside", l2p1: "Near post" } },
  def: ["We lose it high", "Press together", "Front three hunt · midfield follows", "When we lose it high up the pitch, we press straight away, all together. The front three curve their runs to trap the ball on one side."],
  defX: { cam: [50, 70, 1.15], areas: ["l2p0", "l2p1", "l2p2", "l1p0", "l1p1", "l1p2"], pos: { l2p1: [46, 84], l2p0: [26, 82], l2p2: [66, 82], l1p0: [36, 68], l1p1: [50, 60], l1p2: [64, 68], l0p0: [20, 48], l0p1: [40, 44], l0p2: [60, 44], l0p3: [80, 48], gk: [50, 22], ol0p2: [38, 88], ol0p1: [62, 88], ol0p0: [86, 82], ol0p3: [14, 82] }, ball: "ol0p2", tags: { l2p1: "Press" } },
  mistake: ["The mistake", "Pressing alone", "One goes · nobody follows", "The mistake is one player pressing on their own. They get passed around easily, and the press is broken."],
  mistakeX: { cam: [50, 70, 1.2], pos: { l2p1: [36, 86], l2p0: [20, 64], l2p2: [80, 64], l1p0: [36, 50], l1p1: [50, 46], l1p2: [64, 50] }, arrows: [{ k: "pass", a: "ol0p2", b: "ol0p1" }], ball: "ol0p1", bad: ["l2p1"], tags: { l2p1: "Alone" } },
  recap: ["Send it to your team", "The 4-3-3", "Build up · triangles · press together", "That's the 4-3-3. Build from the back, make triangles in midfield, and press together as a team."],
});

// 3-5-2 keys: gk, l0p0 LB, l0p1 CB, l0p2 RB, l1p0 LWB, l1p1 LCM, l1p2 CM, l1p3 RCM, l1p4 RWB, l2p0 LF, l2p1 RF
add("11v11", "3-5-2", "3-5-2", {
  intro: ["11-a-side", "The 3-5-2", "Three centre backs · wing-backs", "The 3-5-2 has three centre backs, five in midfield including two wing-backs, and two strikers. Watch how it moves as the ball goes forward."],
  build: ["Goal kick", "Build from the back", "Back three spread · keeper makes four", "Goal kick. The back three spread out, and with the keeper that's four of us against their front players. The holding mid shows in front."],
  buildX: { pos: { l0p0: [18, 14], l0p1: [50, 9], l0p2: [82, 14], l1p2: [50, 24], l1p0: [6, 40], l1p4: [94, 40] }, arrows: [{ k: "pass", a: "gk", b: "l0p0" }, { k: "pass", a: "l0p0", b: "l1p2" }], areas: ["l0p0", "l0p1", "l0p2", "l1p2"], tags: { l1p2: "Shows" } },
  mid: ["Into midfield", "Wing-backs go high", "Lots of passing options", "Into midfield, the three centre mids give lots of passing options, and the wing-backs push high, almost like wingers."],
  midX: { pos: { l1p0: [6, 60], l1p4: [94, 60], l1p1: [34, 50], l1p3: [66, 50], l1p2: [50, 38] }, arrows: [{ k: "pass", a: "l1p2", b: "l1p3" }, { k: "pass", a: "l1p3", b: "l1p4" }], areas: ["l1p1", "l1p2", "l1p3", "l1p4"], tags: { l1p4: "Wing-back" } },
  att: ["Their half", "Get it wide", "Wing-back carries · strikers ready", "In their half, the wing-back carries it forward to cross, and both strikers get ready in the middle. A midfielder supports just behind."],
  attX: { pos: { l2p0: [42, 84], l2p1: [58, 86], l1p3: [66, 72] }, arrows: [{ k: "dribble", a: "l1p4", b: [92, 78] }], areas: ["l1p4", "l2p0", "l2p1"] },
  box: ["The finish", "Two strikers in the box", "Far wing-back arrives", "The cross goes in for the two strikers, and the far wing-back arrives at the back post. The centre backs and the holding mid stay back."],
  boxX: { pos: { l2p0: [44, 90], l2p1: [56, 91], l1p0: [24, 86], l1p1: [40, 76], l1p4: [92, 84] }, arrows: [{ k: "pass", a: "l1p4", b: "l2p1" }], tags: { l2p1: "Near post", l1p0: "Arrives" } },
  def: ["We lose it", "A back five", "Wing-backs drop in", "When we lose it, the wing-backs drop in and we defend as a back five, with three midfielders in front. The strikers push them wide."],
  defX: { pos: { l1p0: [8, 16], l1p4: [82, 16], l0p0: [26, 12], l0p1: [42, 10], l0p2: [58, 12], l1p1: [30, 28], l1p2: [44, 28], l1p3: [58, 28], l2p0: [36, 44], l2p1: [52, 44] }, ball: "ol1p1", tags: { l1p0: "Drops in", l1p4: "Drops in" } },
  mistake: ["The mistake", "Wing-back caught upfield", "Space behind · a 2 v 1", "The mistake is a wing-back caught high up the pitch. They get in behind, and our wide centre back is two against one."],
  mistakeX: { cam: [28, 34, 1.3], pos: { l1p0: [10, 70], ol1p3: [12, 34], ol0p3: [22, 46] }, ball: "ol1p3", arrows: [{ k: "pass", a: "ol1p2", b: "ol1p3" }], bad: ["l1p0", "l0p0"], tags: { l1p0: "Caught up" }, zones: [{ r: [2, 14, 34, 44], t: "bad", label: "2 v 1" }] },
  recap: ["Send it to your team", "The 3-5-2", "Back three · midfield five · two up top", "That's the 3-5-2. A back three with a spare, a midfield that controls the game, and wing-backs who never stop running."],
});

// 4-2-3-1 keys: gk, l0p0 LB, l0p1 LCB, l0p2 RCB, l0p3 RB, l1p0 LDM, l1p1 RDM, l2p0 LM, l2p1 AM (10), l2p2 RM, l3p0 ST
add("11v11", "4-2-3-1", "4-2-3-1", {
  intro: ["11-a-side", "The 4-2-3-1", "Two holders · a number 10", "The 4-2-3-1 is a back four, two holding mids, three attacking mids and a striker. Watch how it moves as the ball goes forward."],
  build: ["Goal kick", "Build from the back", "Centre backs split · pivot shows", "Goal kick. The centre backs split and the full backs go wide. The two holding mids show in front, one a little higher than the other."],
  buildX: { pos: { l0p1: [28, 10], l0p2: [72, 10], l1p0: [42, 24], l1p1: [58, 30] }, arrows: [{ k: "pass", a: "gk", b: "l0p1" }, { k: "pass", a: "l0p1", b: "l1p0" }], areas: ["l0p1", "l0p2", "l1p0", "l1p1"], tags: { l1p0: "Pivot", l1p1: "Pivot" } },
  mid: ["Into midfield", "Find the number 10", "Between their lines", "Into midfield, the ball goes to the number ten, in the space between their midfield and defence. Both holders stay behind the ball."],
  midX: { pos: { l2p1: [50, 58], l0p0: [8, 48], l0p3: [92, 48] }, arrows: [{ k: "pass", a: "l1p0", b: "l2p1" }], areas: ["l1p0", "l1p1", "l2p1"], tags: { l2p1: "Number 10" } },
  att: ["Their half", "Cut in · overlap", "Wide attackers in · full backs round", "In their half, the wide attackers cut inside, and the full backs overlap to give us width outside them."],
  attX: { pos: { l2p2: [76, 76], l0p3: [92, 76], l3p0: [50, 86] }, arrows: [{ k: "pass", a: "l2p1", b: "l2p2" }], areas: ["l2p0", "l2p1", "l2p2", "l0p3"], tags: { l2p2: "Cuts in", l0p3: "Overlap" } },
  box: ["The finish", "Cross for the striker", "Near post · far winger · 10 at the edge", "The full back crosses. The striker attacks the near post, the far winger arrives, and the number ten waits at the edge."],
  boxX: { pos: { l0p3: [92, 84], l3p0: [46, 91], l2p0: [62, 90], l2p1: [52, 78] }, arrows: [{ k: "pass", a: "l2p2", b: "l0p3" }, { k: "pass", a: "l0p3", b: "l3p0" }], tags: { l3p0: "Near post", l2p0: "Arrives", l2p1: "Edge" } },
  def: ["We lose it", "Drop into a 4-4-1-1", "Wide players drop · 10 behind the striker", "When we lose it, the wide attackers drop back into midfield. We become a 4-4-1-1, with the number ten just behind the striker."],
  defX: { pos: { l2p0: [14, 30], l2p2: [76, 30], l1p0: [36, 28], l1p1: [56, 28], l2p1: [46, 42], l3p0: [46, 52] }, ball: "ol1p1", tags: { l2p0: "Drops", l2p2: "Drops" } },
  mistake: ["The mistake", "Both holders go forward", "Nobody in front of the back four", "The mistake is both holding mids racing forward. Then there's nobody in front of the back four, and one pass cuts us open."],
  mistakeX: { cam: [50, 36, 1.2], pos: { l1p0: [40, 52], l1p1: [60, 52], ol2p0: [46, 28] }, ball: "ol2p0", arrows: [{ k: "pass", a: "ol1p1", b: "ol2p0" }], bad: ["l1p0", "l1p1"], zones: [{ r: [26, 20, 74, 40], t: "bad", label: "Empty" }] },
  recap: ["Send it to your team", "The 4-2-3-1", "Two holders · three creators · a striker", "That's the 4-2-3-1. Two holders to protect us, three creators to attack, and a striker to finish it off."],
});

// Checked once, so a mistake in this file can't break a page.
export const CLUB_FILMS = RAW.map((x) => ({ ...x, film: cleanFilm(x.film) })).filter((x) => x.film);
export const clubFilmFor = (format, formation) => CLUB_FILMS.find((x) => x.format === format && x.formation === formation) || null;
export const clubFilmById = (from) => CLUB_FILMS.find((x) => x.film.from === from) || null;
// What to call a formation for people (the diamond is written 4-1-2-1-2).
export const formationName = (format, formation) => clubFilmFor(format, formation)?.name || formation;
