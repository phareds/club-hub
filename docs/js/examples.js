// Example teams: a full U8 (7v7), U10 (9v9) and U14 (11v11) team so coaches can see what a finished
// team looks like, as a coach and as a parent. Nothing here is saved anywhere: it is built in the
// browser from the club's starter content and the videos already in the Skills library.
// Players are "Player 1", "Player 2" and so on. There are never any real children's names here.
import { buildPlan, buildWeeks } from "./starter.js";
import { positionsFor, parseFormation, gridSize, cellKey, dzUsual } from "./pitch.js";
import { skillLabel, addDays, mondayOf, todayStr } from "./util.js";

export const EXAMPLE_PREFIX = "ex-";
export const isExampleId = (id) => typeof id === "string" && id.startsWith(EXAMPLE_PREFIX);

const DEFS = [
  { id: "ex-u8", age: "U8", level: "beginner", name: "U8 Example Team" },
  { id: "ex-u10", age: "U10", level: "intermediate", name: "U10 Example Team" },
  { id: "ex-u14", age: "U14", level: "advanced", name: "U14 Example Team" },
];
export const EXAMPLE_IDS = DEFS.map((d) => d.id);

const LEVEL_FIT = { beginner: ["beginner", "all"], intermediate: ["intermediate", "all", "beginner"], advanced: ["advanced", "intermediate", "all"] };
// Videos from the Skills library for one skill, best rated first, at the team's level where possible.
function pick(videos, skill, level, count, used) {
  const okUrl = (u) => { try { return new URL(u).protocol === "https:"; } catch { return false; } };
  const score = (v) => (v.good || 0) * 2 + (v.ok || 0) - (v.notUseful || 0) * 2;
  const fit = LEVEL_FIT[level] || LEVEL_FIT.beginner;
  const rank = (v) => { const i = fit.indexOf(v.level); return i < 0 ? fit.length : i; };
  return (videos || []).filter((v) => v && (!skill || v.skill === skill) && okUrl(v.url) && !(used && used.has(v.url)))
    .sort((a, b) => rank(a) - rank(b) || score(b) - score(a) || String(a.title).localeCompare(String(b.title)))
    .slice(0, count)
    .map((v) => { used?.add(v.url); return { title: String(v.title || "").slice(0, 120), url: String(v.url).slice(0, 500) }; });
}

// What each kind of player does in each ball position, by age.
const kindOf = (pos) => (pos.key === "gk" ? "gk" : pos.line === 0 ? "back" : pos.line === pos.n - 1 ? "fwd" : "mid");
const MOMENT_TEXT = {
  beginner: {
    ourGK: { gk: "Roll or pass it to a back who's standing wide. No big kicks.", back: "Go wide to the edge of the box and face up the pitch.", mid: "Come towards the ball so the back can pass to you.", fwd: "Stay up near halfway so we have space to play into." },
    theirGK: { gk: "Stand at the top of your box, ready to come out.", back: "Drop back towards our goal and spread out.", mid: "Find a player to stand near, between them and our goal.", fwd: "Stand near their backs so they don't get an easy pass." },
    general: { gk: "Talk to your backs and tell them where to go.", back: "Stay wide when we have it. Get goal side when we don't.", mid: "Spread out. Don't all chase the ball.", fwd: "Stay high and be ready to shoot." },
  },
  intermediate: {
    ourGK: { gk: "Pass to the free back. If they press all of them, kick it long down the line.", back: "Split wide to the edges of the box and open your body to face forward.", mid: "One midfielder comes short in the middle, the others stay wide.", fwd: "Push up to stretch their back line and make room behind." },
    theirGK: { gk: "Step up to the edge of the box to sweep any long ball.", back: "Hold a line together near halfway. Don't let anyone run in behind.", mid: "Mark the space in front of their midfielders and win the second ball.", fwd: "Stand between their backs so the keeper has to kick long." },
    general: { gk: "Keep talking. Be our extra passer when we have the ball.", back: "When we lose it, get back in shape first. When we win it, pass forward.", mid: "Pass and move: play it, then find a new space.", fwd: "Make runs into the space between their backs." },
    left: { gk: "Move across to cover the left side of the goal.", back: "Left back overlaps. The other backs shift across and one stays home.", mid: "Left mid gets wide to give a passing option. The centre mid supports behind.", fwd: "Strikers attack the near post and the far post." },
  },
  advanced: {
    ourGK: { gk: "Play into the holding midfielder or the free centre back. Go long only if they press all six.", back: "Centre backs split to the edges of the box. Full backs push high and wide.", mid: "Holding mid drops between the centre backs. The other mids find the pockets.", fwd: "Pin their back line. One forward drops in to give a long option." },
    theirGK: { gk: "Hold a high starting spot so you can sweep balls over the top.", back: "Step up as a line to squeeze the space. Full backs tuck in.", mid: "Mark their midfielders tight so the keeper has no short pass.", fwd: "Press their centre backs and cut the pass to the full back." },
    general: { gk: "Be the sweeper behind a high line. Call out the shape.", back: "Keep a compact back line. Step up together when the ball goes back.", mid: "Scan before every touch. Keep the distances short between the lines.", fwd: "When we lose it, press for three seconds straight away." },
    left: { gk: "Move across and set yourself for a cross.", back: "Left back overlaps the winger. The far full back tucks in to make a back three.", mid: "Holding mid stays behind the ball. Others arrive late at the edge of the box.", fwd: "Attack the near post, far post and the penalty spot." },
    press: { gk: "Starting spot high, ready to sweep.", back: "Push up to halfway and squeeze the space.", mid: "Each mid marks a player tight. Win the second ball.", fwd: "Curved runs at their backs to force the ball one way." },
  },
};
function momentsFor(level, format, positions, videos, used) {
  const n = gridSize(format), mid = Math.floor((n - 1) / 2);
  const T = MOMENT_TEXT[level] || MOMENT_TEXT.beginner;
  const notes = (set) => Object.fromEntries(positions.map((p) => [p.key, set[kindOf(p)]]));
  const list = [
    { name: "Our goal kick", cell: cellKey(0, mid), notes: notes(T.ourGK), videos: [] },
    { name: "Their goal kick", cell: cellKey(n - 1, mid), notes: notes(T.theirGK), videos: [] },
    { name: "General play", cell: cellKey(1, 1), notes: notes(T.general), videos: [] },
  ];
  if (T.left) list.push({ name: "Attacking down the left", cell: cellKey(n - 2, 0), notes: notes(T.left), videos: [] });
  if (T.press) list.push({ name: "Pressing high", cell: cellKey(n - 1, 0), notes: notes(T.press), videos: [] });
  return list;
}

const MONTHS = {
  beginner: [["Ball mastery and fun", "Lots of touches. Every player happy to have the ball at their feet."], ["Dribbling", "Keep the ball close with small touches and look up."], ["Passing", "Pass with the inside of the foot to a teammate."], ["Shooting", "Have a go! A shot whenever we're near the goal."], ["Spreading out", "Find space instead of all chasing the ball."], ["Defending", "Stay on your feet and get between the ball and our goal."], ["Fun games", "Show off what we've learned in small games."]],
  intermediate: [["Ball mastery, both feet", "Comfortable using the weaker foot in tight spaces."], ["Pass and move", "Pass, then move into a new space."], ["Receiving on the half-turn", "First touch that faces forward."], ["Finishing", "Pick a corner and shoot low."], ["Pressing", "Three seconds to win it back, then back into shape."], ["1v1s", "Brave in 1v1s, attacking and defending."], ["Playing out from the back", "Calm goal kicks and passing through the thirds."]],
  advanced: [["Ball mastery at speed", "Quick feet in tight areas at pace."], ["Combination play", "One-twos, overlaps and third-man runs."], ["Playing out from the back", "Build out under pressure with the holding mid."], ["Pressing as a team", "Press together and win the second ball."], ["Switching play", "Find the space on the other side quickly."], ["Set pieces", "Know our corners and free kicks for and against."], ["Game management", "Make the right decision when ahead or behind."]],
};

const HOME = [
  { skill: "ballMastery", title: "Ball mastery at home", intro: "Ten minutes, two or three times a week, in a bit of space in the backyard." },
  { skill: "dribbling", title: "Dribbling challenges", intro: "Set up a few shoes or cones and try these together. Small touches, head up." },
  { skill: "passing", title: "Passing against a wall", intro: "A wall or a fence is the perfect training partner. Use both feet." },
  { skill: "shooting", title: "Shooting practice", intro: "Two shoes make a goal. Aim low into the corners." },
  { skill: "mindset", title: "Being a good teammate", intro: "Watch together and talk about it after training." },
];
const HOME_NOTE = { beginner: "Try it a few times, then show a grown-up.", intermediate: "Do it with your weaker foot too.", advanced: "Time yourself and try to beat it next week." };

// One example team's Team Foundations. It's also a built-in template coaches can copy into their team.
function planFor(def, year, videos) {
  const used = new Set();
  const built = buildPlan(def.age, def.level, { positionsOf: (f, form) => positionsFor(parseFormation(form, f)), grid: gridSize });
  const plan = JSON.parse(JSON.stringify(built));
  plan.template = true;
  plan.message = `${plan.message} This is an example team: every name and player here is made up.`;
  plan.formations = plan.formations.slice(0, 2).map((f, i) => {
    const positions = positionsFor(parseFormation(f.formation, plan.format));
    return { ...f, moments: momentsFor(def.level, plan.format, positions, videos, used), videos: [] }; // no example videos in How we line up
  });
  plan.setPlays = plan.setPlays.map((sp, i) => ({ ...sp, id: `${def.id}-sp${i + 1}` }));
  const sv = {};
  const put = (type, skill) => { const v = pick(videos, skill, def.level, 1, used); if (v.length && plan.setPlays.some((sp) => sp.type === type)) sv[type] = v; };
  put("cornerFor", "shooting"); put("cornerAgainst", "defending"); put("goalKickFor", "passing"); put("freeKickFor", "shooting");
  if (Object.keys(sv).length) plan.sectionVideos = sv;
  plan.videos = [...pick(videos, "mindset", def.level, 1, used), ...pick(videos, "fun", def.level, 1, used), ...pick(videos, "patterns", def.level, 1, used)];
  if (!plan.videos.length) plan.videos = pick(videos, null, def.level, 2, used); // a small library: the best rated of any skill
  plan.months = MONTHS[def.level].map(([focus, notes], i) => ({ month: `${year}-${String(i + 3).padStart(2, "0")}`, focus, notes }));
  return plan;
}

const FIRST_WEEK_BACK = 2; // the examples start two weeks ago, so there are past, current and coming weeks

// Everything for the three example teams. videos: the club's Skills library (or the preview's sample videos).
export function buildExamples(videos = [], { year = new Date().getFullYear(), today = todayStr() } = {}) {
  const first = addDays(mondayOf(today), -7 * FIRST_WEEK_BACK);
  const out = { teams: [], plans: {}, weeks: {}, homes: {}, lineups: {}, matches: {}, cheers: {}, events: {} };
  for (const def of DEFS) {
    out.teams.push({ id: def.id, name: def.name, year, example: true });
    const plan = planFor(def, year, videos);
    // Danger zones suit the younger teams most, so the U8 and U10 examples show the usual ones.
    if (def.age !== "U14") plan.danger = { on: true, grid: dzUsual() };
    out.plans[def.id] = plan;
    const raw = buildWeeks(def.age, def.level, first, addDays, { weeks: 10, perWeek: 2, labelOf: skillLabel });
    const wused = new Set();
    out.weeks[def.id] = raw.map((w, i) => ({ id: `${def.id}-w${i + 1}`, ...w, links: pick(videos, w.skill, def.level, 1, wused) }));
    plan.outline = raw.map((w, i) => `Week ${i + 1}: ${w.title}`).join("\n");
    out.homes[def.id] = HOME.map((h, i) => {
      const items = pick(videos, h.skill, def.level, 4, new Set()).map((v) => ({ ...v, note: HOME_NOTE[def.level] }));
      return { id: `${def.id}-h${i + 1}`, title: h.title, skill: h.skill, order: i, intro: h.intro, items };
    }).filter((h) => h.items.length);
    // A made-up fixture list: two matches played and three to come, every second Saturday.
    const sat = addDays(mondayOf(today), 5);
    out.matches[def.id] = ["Example Rovers", "Sample City", "Practice United", "Demo Wanderers", "Model Park"].map((opp, i) => ({
      id: `${def.id}-m${i + 1}`, date: addDays(sat, (i - 2) * 7), time: ["09:00", "10:30", "09:00", "11:15", "09:00"][i],
      opponent: `${opp} ${def.age}`, homeAway: i % 2 ? "away" : "home", ground: i % 2 ? `${opp} Reserve (example)` : "Our home ground (example)", address: "",
      round: `Round ${i + 1}`, notes: i === 2 ? "Please arrive 30 minutes before kick-off to warm up." : "",
      videos: i < 2 ? pick(videos, null, def.level, 1, new Set()) : [],
    }));
    // Made-up celebrations: birthdays through the year (two coming up soon), awards and milestones from the
    // matches played, and team goals with the matches where the team did them.
    const played = addDays(sat, -7), played2 = addDays(sat, -14);
    const bdays = [[3, 4], [20, 8], [-12, 1], [41, 11], [68, 6], [97, 3], [133, 10], [171, 5], [212, 9], [256, 2], [301, 7], [338, 12]];
    out.cheers[def.id] = [
      ...bdays.map(([d, n], i) => ({ id: `${def.id}-b${i + 1}`, kind: "birthday", name: `Player ${n}`, md: addDays(today, d).slice(5) })),
      { id: `${def.id}-c3`, kind: "award", date: played, award: "potm", title: "", who: "Player 2", note: "Kept the ball close and looked up before every pass." },
      { id: `${def.id}-c5`, kind: "award", date: played, award: "spirit", title: "", who: "Player 9", note: "Cheered on every teammate and helped pack up the goals." },
      { id: `${def.id}-c6`, kind: "award", date: played2, award: "potm", title: "", who: "Player 6", note: "Won the ball back three times and passed it straight away." },
      { id: `${def.id}-c7`, kind: "award", date: played2, award: "improved", title: "", who: "Player 11", note: "Called for the ball every time we had it." },
      { id: `${def.id}-c4`, kind: "milestone", date: played, title: "10 games together as a team", who: "", note: "" },
      { id: `${def.id}-c8`, kind: "milestone", date: played2, title: "First goal of the season", who: "Player 3", note: "A first-time finish from a cut-back." },
      { id: `${def.id}-c9`, kind: "milestone", date: addDays(played2, -7), title: "Every player has now played in goal", who: "", note: "" },
      { id: `${def.id}-g1`, kind: "goal", date: addDays(played, -21), title: "Keep a clean sheet", note: "Everyone defends, even the strikers.", hits: [{ date: played, vs: `Sample City ${def.age}`, note: "" }] },
      { id: `${def.id}-g2`, kind: "goal", date: addDays(played, -21), title: "Two different scorers", note: "", hits: [{ date: played2, vs: `Example Rovers ${def.age}`, note: "Player 3 and Player 7 both scored." }, { date: played, vs: `Sample City ${def.age}`, note: "" }] },
      { id: `${def.id}-g3`, kind: "goal", date: addDays(played, -21), title: "Five passes before a shot", note: "Keep the ball and be patient.", hits: [] },
    ];
    // Made-up calendar events around the matches: extra training, a team photo, a break and an end-of-year party.
    out.events[def.id] = [
      { id: `${def.id}-e1`, date: addDays(sat, 4), time: "17:30", kind: "training", title: "Extra training session (example)", place: "Our home ground (example)", note: "" },
      { id: `${def.id}-e2`, date: addDays(sat, -3), time: "17:00", kind: "training", title: "Training moved to Wednesday (example)", place: "Our home ground (example)", note: "The usual field is closed for mowing." },
      { id: `${def.id}-e3`, date: addDays(sat, 1), time: "10:00", kind: "club", title: "Team photo day (example)", place: "Club rooms (example)", note: "Wear the full home kit." },
      { id: `${def.id}-e4`, date: addDays(sat, 15), time: "16:00", kind: "social", title: "End-of-year party (example)", place: "Club rooms (example)", note: "Bring a plate to share." },
      { id: `${def.id}-e5`, date: addDays(sat, 22), time: "", kind: "other", title: "No training: summer break (example)", place: "", note: "Training starts again in the new year." },
    ];
    // Made-up labels on the positions, to show where a coach would put each child's first name.
    out.lineups[def.id] = plan.formations.map((f) => {
      const ps = positionsFor(parseFormation(f.formation, plan.format));
      return Object.fromEntries(ps.map((p, i) => [p.key, `Player ${i + 1}`]));
    });
  }
  return out;
}

// The three Team Foundations as built-in templates, for "Start from a template" and the Templates page.
export function exampleTemplates(videos = [], opts = {}) {
  const d = buildExamples(videos, opts);
  return d.teams.map((t) => ({ team: { ...t, name: t.name.replace(" Example Team", " club example") }, plan: d.plans[t.id] }));
}
