// Celebrations: players' birthdays, team milestones and awards (Dec 2026).
// They live in the team's own "cheers" list, which only that team's coaches and families (and the
// administrator) can read. Birthdays are a first name and a day of the year only: never the year
// the child was born, so no age or date of birth is ever kept.

export const CHEER_KINDS = ["goal", "birthday", "milestone", "award"];
export const CHEER_MAX = { name: 40, title: 80, who: 80, note: 500, vs: 80, hitNote: 200, hits: 60 };
// Team goals the coaches set, like keeping a clean sheet. Each time the team does it, it's ticked off with
// the date (and the match), so the page shows how often the team has done it.
export const GOAL_IDEAS = ["Keep a clean sheet", "Two different scorers", "Three different scorers", "Five passes before a shot",
  "Score from a corner or free kick", "Win the ball back in their half", "Everyone touches the ball in the build-up to a goal", "Come back after going a goal down"];
export const AWARDS = [
  ["potm", "Player of the match"],
  ["coach", "Coach's award"],
  ["spirit", "Team spirit award"],
  ["improved", "Most improved"],
  ["season", "Season award"],
  ["other", "Another award"],
];
export const awardLabel = (k) => (AWARDS.find(([key]) => key === k) || AWARDS[AWARDS.length - 1])[1];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const str = (v, n) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
const isYmd = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

// "MM-DD", a real day of the year (29 February allowed).
export function isMonthDay(s) {
  const m = typeof s === "string" && s.match(/^(\d{2})-(\d{2})$/);
  if (!m) return false;
  const mo = +m[1], d = +m[2];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= DAYS_IN[mo - 1];
}
export const monthDay = (month, day) => `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
export const birthdayLabel = (md) => (isMonthDay(md) ? `${+md.slice(3)} ${MONTHS[+md.slice(0, 2) - 1]}` : "");

// One celebration, tidied up, or null if it isn't one.
export function cleanCheer(c) {
  if (!c || typeof c !== "object" || !CHEER_KINDS.includes(c.kind)) return null;
  const id = typeof c.id === "string" ? c.id : undefined;
  if (c.kind === "birthday") {
    const name = str(c.name, CHEER_MAX.name);
    return name && isMonthDay(c.md) ? { ...(id ? { id } : {}), kind: "birthday", name, md: c.md } : null;
  }
  const date = isYmd(c.date) ? c.date : "";
  const title = str(c.title, CHEER_MAX.title), who = str(c.who, CHEER_MAX.who);
  const note = typeof c.note === "string" ? c.note.trim().slice(0, CHEER_MAX.note) : "";
  if (!date) return null;
  if (c.kind === "goal") {
    const hits = (Array.isArray(c.hits) ? c.hits : []).map((h) => h && isYmd(h.date) ? { date: h.date, vs: str(h.vs, CHEER_MAX.vs), note: str(h.note, CHEER_MAX.hitNote) } : null)
      .filter(Boolean).sort((a, b) => b.date.localeCompare(a.date)).slice(0, CHEER_MAX.hits);
    return title ? { ...(id ? { id } : {}), kind: "goal", date, title, note, hits } : null;
  }
  if (c.kind === "milestone") return title ? { ...(id ? { id } : {}), kind: "milestone", date, title, who, note } : null;
  const award = AWARDS.some(([k]) => k === c.award) ? c.award : "other";
  if (!who || (award === "other" && !title)) return null;
  return { ...(id ? { id } : {}), kind: "award", date, award, title, who, note };
}
export const cleanCheers = (list) => (Array.isArray(list) ? list : []).map(cleanCheer).filter(Boolean);

// The award's name: the coach's own name for it, or the usual name.
export const awardName = (c) => c.title || awardLabel(c.award);

// How many days until the next birthday on this day of the year (0 = today).
// In a year without 29 February, that birthday is celebrated on 28 February.
export function daysUntil(md, today) {
  if (!isMonthDay(md) || !isYmd(today)) return Infinity;
  const [y, m, d] = today.split("-").map(Number);
  const t = Date.UTC(y, m - 1, d);
  for (const yr of [y, y + 1]) {
    let mo = +md.slice(0, 2), day = +md.slice(3);
    const leap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
    if (mo === 2 && day === 29 && !leap) day = 28;
    const at = Date.UTC(yr, mo - 1, day);
    if (at >= t) return Math.round((at - t) / 864e5);
  }
  return Infinity;
}

// Birthdays in the next few days (today first).
export function birthdaysAhead(list, today, days = 30) {
  return cleanCheers(list).filter((c) => c.kind === "birthday")
    .map((c) => ({ ...c, inDays: daysUntil(c.md, today) }))
    .filter((c) => c.inDays <= days)
    .sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name));
}
// Every birthday, January to December.
export const birthdaysByMonth = (list) => cleanCheers(list).filter((c) => c.kind === "birthday")
  .sort((a, b) => a.md.localeCompare(b.md) || a.name.localeCompare(b.name));
// Milestones or awards, newest first.
export const newestFirst = (list, kind) => cleanCheers(list).filter((c) => c.kind === kind)
  .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

// Team goals, the ones done most recently first, then the newest set.
export const goalsList = (list) => cleanCheers(list).filter((c) => c.kind === "goal")
  .sort((a, b) => (b.hits[0]?.date || "").localeCompare(a.hits[0]?.date || "") || b.date.localeCompare(a.date));
// Every time the team reached one of its goals, newest first.
export const goalHits = (list) => goalsList(list).flatMap((g) => g.hits.map((h, i) => ({ ...h, goalId: g.id, title: g.title, i })))
  .sort((a, b) => b.date.localeCompare(a.date));

// Every name a celebration holds, so they can be kept out of anything sent to an AI.
export const cheerNames = (list) => cleanCheers(list).flatMap((c) => (c.kind === "birthday" ? [c.name] : c.who ? c.who.split(/\s*(?:,|&|\band\b)\s*/i) : [])).filter(Boolean);
